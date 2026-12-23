// Builds the two terrain images of the relief map from one NOAA ETOPO 2022 tile; see docs/relief-map.md.
// Usage: npm run relief:build -- path/to/ETOPO_2022_v1_15s_N45E120_surface.tif
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

import { RELIEF_AREA, rasterize } from "../src/relief.js";
import { encodeGray } from "./gray-png.mjs";
import { lightness, mapColours, shadeColour } from "./relief-shading.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
/** Rows run south from `north` and columns east from `west`, `perDegree` to a degree. */
const TILE = Object.freeze({
  sha256: "6468864758e6eab87a6d5349280d5eab1764a1e239d8e944159b6eeb2396bf9a",
  west: 120, north: 45, perDegree: 240, size: 3600, block: 256,
});
/** Elevation, in metres, at the top of the height image's range. Hallasan reaches 1,947. */
const TOP_ELEVATION = 1950;
const SHADE_PER_UNIT = 1.5;
const HEIGHT_PER_UNIT = 0.5;
/** Fewer grey levels than PNG allows: steps of under 2% brightness are invisible and save 40 KB. */
const SHADE_LEVELS = 63;
const MAXIMUM_BYTES = 250_000;

/** Unpacks this one GeoTIFF, whose checksum is known: deflated blocks of 32-bit floats with the floating-point predictor. */
function readElevations(file) {
  const { size, block } = TILE;
  const directory = file.readUInt32LE(4);
  const tags = new Map(Array.from({ length: file.readUInt16LE(directory) }, (_, index) => {
    const at = directory + 2 + 12 * index;
    return [file.readUInt16LE(at), { count: file.readUInt32LE(at + 4), at: file.readUInt32LE(at + 8) }];
  }));
  const [offsets, lengths] = [324, 325].map((tag) => {
    const { count, at } = tags.get(tag);
    return Array.from({ length: count }, (_, index) => file.readUInt32LE(at + 4 * index));
  });
  const elevations = new Float32Array(size * size);
  const number = new DataView(new ArrayBuffer(4));
  const blocksAcross = Math.ceil(size / block);
  offsets.forEach((offset, index) => {
    const bytes = inflateSync(file.subarray(offset, offset + lengths[index]));
    const left = index % blocksAcross * block;
    const top = Math.floor(index / blocksAcross) * block;
    for (let y = 0; y < Math.min(block, size - top); y += 1) {
      const row = bytes.subarray(y * block * 4, (y + 1) * block * 4);
      for (let i = 1; i < row.length; i += 1) row[i] += row[i - 1];
      for (let x = 0; x < Math.min(block, size - left); x += 1) {
        // The predictor stores the four bytes of each number in four separate runs.
        for (let byte = 0; byte < 4; byte += 1) number.setUint8(byte, row[byte * block + x]);
        elevations[(top + y) * size + left + x] = number.getFloat32(0);
      }
    }
  });
  return elevations;
}

/** Mean height above sea level of every grid cell, as a share of TOP_ELEVATION. */
function sampleHeights(elevations, { minX, maxY, scale, offsetX, offsetY }, perUnit, samples) {
  const { west, north, perDegree, size } = TILE;
  const at = (column, row) => Math.max(0, elevations[row * size + column]);
  const elevation = (longitude, latitude) => {
    const [x, y] = [(longitude - west) * perDegree - 0.5, (north - latitude) * perDegree - 0.5];
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - column, y - row];
    return (at(column, row) * (1 - u) + at(column + 1, row) * u) * (1 - v) + (at(column, row + 1) * (1 - u) + at(column + 1, row + 1) * u) * v;
  };
  return grid(perUnit, (column, row) => {
    let sum = 0;
    for (let j = 0.5; j < samples; j += 1) {
      for (let i = 0.5; i < samples; i += 1) {
        const x = RELIEF_AREA.left + (column + i / samples) / perUnit;
        const y = RELIEF_AREA.top + (row + j / samples) / perUnit;
        sum += elevation(minX + (x - offsetX) / scale, maxY - (y - offsetY) / scale);
      }
    }
    return Math.min(1, sum / samples ** 2 / TOP_ELEVATION);
  });
}

function grid(perUnit, value) {
  const columns = RELIEF_AREA.width * perUnit;
  const rows = RELIEF_AREA.height * perUnit;
  const values = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) values[row * columns + column] = value(column, row);
  }
  return { columns, rows, values };
}

function blur({ columns, rows, values }, sigma) {
  const radius = Math.ceil(sigma * 3);
  const weights = Array.from({ length: 2 * radius + 1 }, (_, index) => Math.exp(-((index - radius) ** 2) / (2 * sigma ** 2)));
  const total = weights.reduce((sum, weight) => sum + weight);
  const pass = (source, length, step, start) => {
    const line = Float64Array.from({ length }, (_, index) => source[start + index * step]);
    return (index) => weights.reduce((sum, weight, i) => sum + weight * line[Math.min(length - 1, Math.max(0, index + i - radius))], 0) / total;
  };
  const across = new Float32Array(values.length);
  for (let row = 0; row < rows; row += 1) {
    const mean = pass(values, columns, 1, row * columns);
    for (let column = 0; column < columns; column += 1) across[row * columns + column] = mean(column);
  }
  const blurred = new Float32Array(values.length);
  for (let column = 0; column < columns; column += 1) {
    const mean = pass(across, rows, columns, column);
    for (let row = 0; row < rows; row += 1) blurred[row * columns + column] = mean(row);
  }
  return { columns, rows, values: blurred };
}

/** Grows land by `steps` cells, so that smoothing between cells never mixes sea into the coast. */
function growLand(region, columns, steps) {
  let grown = region;
  for (let step = 0; step < steps; step += 1) {
    const before = grown;
    grown = before.map((id, index) => id || before[index - 1] || before[index + 1] || before[index - columns] || before[index + columns] || 0);
  }
  return grown;
}

/** Light from the north-west on ridges and valleys. Broad slopes are left out, so that no region is dark as a whole. */
function shadeTerrain(heights) {
  const { columns, rows } = heights;
  const [fine, broad, trend, base] = [0.7, 2.4, 11, 14].map((sigma) => blur(heights, sigma).values);
  const rise = (field, column, row) => {
    const at = (x, y) => field[Math.min(rows - 1, Math.max(0, y)) * columns + Math.min(columns - 1, Math.max(0, x))];
    return ((at(column + 1, row) - at(column - 1, row)) * 0.62 + (at(column, row + 1) - at(column, row - 1)) * 0.78) / 2 * SHADE_PER_UNIT;
  };
  return grid(SHADE_PER_UNIT, (column, row) => {
    const at = row * columns + column;
    return 15 * rise(fine, column, row) + 34 * rise(broad, column, row) - 49 * rise(trend, column, row) + 2.2 * (fine[at] - base[at]);
  }).values;
}

/** Shifts each region's shading until its mean lightness equals the flat colour of the lowest counts. */
function balanceRegions(light, region, regionCount, colour) {
  const limit = (value) => Math.tanh(2 * value);
  const table = Float64Array.from({ length: 2001 }, (_, index) => lightness(shadeColour(colour, index / 1000 - 1)));
  const flat = lightness(colour);
  return Array.from({ length: regionCount }, (_, index) => {
    const cells = light.filter((_, cell) => region[cell] === index + 1);
    let [low, high] = [-1, 1];
    for (let step = 0; step < 20; step += 1) {
      const middle = (low + high) / 2;
      const mean = cells.reduce((sum, value) => sum + table[Math.round((limit(value + middle) + 1) * 1000)], 0) / cells.length;
      if (mean < flat) low = middle; else high = middle;
    }
    return (value) => limit(value + low);
  });
}

const [tilePath] = process.argv.slice(2);
if (!tilePath) throw new Error("Pass the path of the ETOPO 2022 tile; docs/relief-map.md names its address.");
const tile = await readFile(tilePath);
if (createHash("sha256").update(tile).digest("hex") !== TILE.sha256) throw new Error("This is not the ETOPO 2022 tile that the relief map was built from.");
const elevations = readElevations(tile);
const { regions, projection } = JSON.parse(await readFile(join(root, "data/national-map.v1.json"), "utf8"));
const lowest = mapColours(await readFile(join(root, "styles/tokens.css"), "utf8"))[1];

const heights = sampleHeights(elevations, projection, HEIGHT_PER_UNIT, 3);
const highland = growLand(rasterize(regions, HEIGHT_PER_UNIT), heights.columns, 2);
// Square roots give low hills, where most of the country lives, more of the 256 levels.
const heightPixels = Uint8Array.from(heights.values, (height, cell) => highland[cell] ? Math.round(Math.sqrt(height) * 255) : 0);

const detailed = sampleHeights(elevations, projection, SHADE_PER_UNIT, 2);
const light = shadeTerrain(detailed);
const region = rasterize(regions, SHADE_PER_UNIT);
const balanced = balanceRegions(light, region, regions.length, lowest);
// Grey 128 is the flat colour; 1 and 255 are the deepest shadow and the brightest slope.
const shadePixels = Uint8Array.from(growLand(region, detailed.columns, 3), (id, cell) => {
  if (!id) return 128;
  const level = Math.round((balanced[id - 1](light[cell]) + 1) / 2 * (SHADE_LEVELS - 1));
  return 1 + Math.round(level / (SHADE_LEVELS - 1) * 254);
});

const images = {
  "assets/national-relief-height.v1.png": encodeGray(heights.columns, heights.rows, heightPixels),
  "assets/national-relief-shade.v1.png": encodeGray(detailed.columns, detailed.rows, shadePixels),
};
const bytes = Object.values(images).reduce((sum, image) => sum + image.length, 0);
if (bytes > MAXIMUM_BYTES) throw new Error(`Terrain images exceed ${MAXIMUM_BYTES} bytes (${bytes}).`);
for (const [path, image] of Object.entries(images)) {
  await writeFile(join(root, path), image);
  console.log(`Built ${path} (${image.length} bytes).`);
}
