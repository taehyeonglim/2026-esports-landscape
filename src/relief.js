/** @import { MapArea, MapEdge, NationalMap, ViewBox } from "./types.js" */

// Geometry and shading rules of the relief map, without any drawing. Positions are map units: the coordinates of
// data/national-map.v1.json, which the SVG map uses too.

/** The part of the map covered by the terrain images. */
export const RELIEF_AREA = Object.freeze({ left: 2, top: 130, width: 820, height: 640 });
/** The same with room on every side for the light that the coast throws on the water. */
export const SEA_AREA = Object.freeze({ left: -78, top: 50, width: 980, height: 800 });
/** A place far from any coast, used to confirm that land was really drawn. */
export const INLAND = Object.freeze([330, 440]);
/** Map units by which the top of the height image's range moves up the map. */
export const LIFT = 22;
/** Map units from sea level down to the water. This gives the coast its cliffs. */
export const CLIFF = 18;

/**
 * Largest brightening and darkening by terrain, as [light, shadow]. The two darkest count colours are far from their
 * neighbours and take the stronger pair; `from` and `to` are the luminances between which the pairs change over.
 */
export const SHADE = Object.freeze({ low: [0.46, 0.52], high: [0.19, 0.21], from: 0.2, to: 0.27 });

/**
 * Column-major matrix from (x, y, height) to clip space, as a plan oblique view: ground level coincides with an SVG
 * that fits `box` into the same stage, and height moves a point straight up the screen.
 *
 * A pose departs from that still view. `rise` is the share of the full height, and `lean` tips heights to the side and
 * further up; neither moves the ground. `swoop`, from 0 to 1, brings the camera down and round, away from the SVG.
 * @param {ViewBox} box @param {number} width @param {number} height
 * @param {{ rise?: number, lean?: readonly number[], swoop?: number }} [pose]
 */
export function viewMatrix(box, width, height, { rise = 1, lean = [0, 0], swoop = 0 } = {}) {
  const scale = 2 * Math.min(width / box.width, height / box.height) * (1 - 0.12 * swoop);
  const [x, y] = [scale / width, scale / height];
  const [centreX, centreY] = [box.x + box.width / 2, box.y + box.height / 2];
  const [cos, sin] = [Math.cos(0.4 * swoop), Math.sin(0.4 * swoop)];
  const flatten = 1 - 0.45 * swoop;
  const taller = (1 + lean[1]) * (1 + 1.2 * swoop);
  // Southern ground and higher ground are closer to the viewer, and larger once the camera is down.
  const [depth, near] = [1 / 2000, swoop * 0.4 / box.height];
  // Position of the centre after the turn, taken off again so that the map turns around it.
  const [turnedX, turnedY] = [centreX * cos - centreY * sin, centreX * sin + centreY * cos];
  return new Float32Array([
    x * cos, -y * flatten * sin, -depth * sin, -near * sin,
    -x * sin, -y * flatten * cos, -depth * cos, -near * cos,
    x * lean[0] * rise, y * taller * rise, -depth * rise, 0,
    -x * turnedX, y * flatten * turnedY, depth * turnedY, 1 + near * turnedY,
  ]);
}

/** The straight pieces of one region's outline. @param {NationalMap["regions"][number]} region @returns {MapEdge[]} */
export function outlineEdges({ id, path }) {
  return path.split("M").filter(Boolean).flatMap((ring) => {
    const points = ring.replace("Z", "").split("L").map((point) => point.split(",").map(Number));
    const area = Math.abs(points.slice(1).reduce((sum, [bx, by], index) => sum + points[index][0] * by - bx * points[index][1], 0)) / 2;
    return points.slice(1).map(([bx, by], index) => ({ region: id, ax: points[index][0], ay: points[index][1], bx, by, area }));
  });
}

/** Sorts all outlines into coast, which one region has to itself, and borders between two regions. @param {NationalMap["regions"]} regions */
export function mapEdges(regions) {
  /** @type {Map<string, MapEdge>} */
  const single = new Map();
  /** @type {MapEdge[]} */
  const borders = [];
  for (const edge of regions.flatMap(outlineEdges)) {
    const { ax, ay, bx, by } = edge;
    const key = ax < bx || (ax === bx && ay < by) ? `${ax},${ay},${bx},${by}` : `${bx},${by},${ax},${ay}`;
    const twin = single.get(key);
    if (!twin) {
      single.set(key, edge);
      continue;
    }
    single.delete(key);
    // Rounding can fold a tiny island onto itself; such a pair is neither coast nor border.
    if (twin.region !== edge.region) borders.push(edge);
  }
  return { coast: [...single.values()], borders };
}

/**
 * Region at the centre of every cell of a grid: its position in `regions` plus one, or 0 for sea.
 * @param {NationalMap["regions"]} regions @param {number} perUnit cells per map unit @param {MapArea} [area]
 */
export function rasterize(regions, perUnit, area = RELIEF_AREA) {
  const columns = Math.round(area.width * perUnit);
  const rows = Math.round(area.height * perUnit);
  const cells = new Uint8Array(columns * rows);
  regions.forEach((region, index) => {
    /** @type {number[][]} */
    const crossings = Array.from({ length: rows }, () => []);
    for (const { ax, ay, bx, by } of outlineEdges(region)) {
      const [top, bottom] = [ay, by].sort((a, b) => a - b).map((y) => Math.ceil((y - area.top) * perUnit - 0.5));
      for (let row = top; row < bottom; row += 1) {
        const y = area.top + (row + 0.5) / perUnit;
        crossings[row].push((ax + (y - ay) / (by - ay) * (bx - ax) - area.left) * perUnit - 0.5);
      }
    }
    crossings.forEach((row, y) => {
      row.sort((a, b) => a - b);
      for (let i = 1; i < row.length; i += 2) cells.fill(index + 1, y * columns + Math.ceil(row[i - 1]), y * columns + Math.ceil(row[i]));
    });
  });
  return cells;
}

/**
 * Marks every cell that holds any land, including islets smaller than a cell.
 * @param {NationalMap["regions"]} regions @param {number} perUnit @param {MapArea} [area]
 */
export function landCells(regions, perUnit, area = RELIEF_AREA) {
  const columns = Math.round(area.width * perUnit);
  const cells = rasterize(regions, perUnit, area).map(Math.sign);
  for (const { ax, ay, bx, by } of mapEdges(regions).coast) {
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * perUnit * 4);
    for (let i = 0; i <= steps; i += 1) {
      const column = Math.floor((ax + (bx - ax) * i / steps - area.left) * perUnit);
      const row = Math.floor((ay + (by - ay) * i / steps - area.top) * perUnit);
      cells[row * columns + column] = 1;
    }
  }
  return cells;
}

/** Averages every cell with its neighbours up to `radius` away, three times in each direction. @param {Float32Array} cells @param {number} columns @param {number} radius */
function soften(cells, columns, radius) {
  let current = cells;
  for (const step of [1, columns, 1, columns, 1, columns]) {
    const next = new Float32Array(current.length);
    for (let cell = radius * step; cell < next.length - radius * step; cell += 1) {
      let sum = 0;
      for (let offset = -radius; offset <= radius; offset += 1) sum += current[cell + offset * step];
      next[cell] = sum / (2 * radius + 1);
    }
    current = next;
  }
  return current;
}

/** Light that the coast throws on the water, from 0 to 255, on a grid over SEA_AREA. @param {NationalMap["regions"]} regions */
export function seaLight(regions) {
  const perUnit = 1 / 4;
  const columns = SEA_AREA.width * perUnit;
  const near = soften(Float32Array.from(landCells(regions, perUnit, SEA_AREA)), columns, 1);
  const wide = soften(near, columns, 4);
  return { columns, rows: SEA_AREA.height * perUnit, light: Uint8Array.from(near, (value, cell) => 255 * (0.5 * value + 0.4 * wide[cell])) };
}
