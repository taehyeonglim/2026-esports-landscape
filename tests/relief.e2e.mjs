import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { decodeGray } from "../scripts/gray-png.mjs";
import { lightness, mapColours, shadeColour } from "../scripts/relief-shading.mjs";
import { RELIEF_AREA, mapEdges, rasterize } from "../src/relief.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const map = JSON.parse(await read("data/national-map.v1.json"));
const colours = mapColours((await read("styles/tokens.css")).toString());
const shade = decodeGray(await read("assets/national-relief-shade.v1.png"));
const perUnit = shade.width / RELIEF_AREA.width;

/** Places inland, away from the light along outlines, with the shade stored there. One in every 7 by 7 cells. */
const samples = (() => {
  const region = rasterize(map.regions, perUnit);
  const nearOutline = new Uint8Array(region.length);
  const { coast, borders } = mapEdges(map.regions);
  for (const { ax, ay, bx, by } of [...coast, ...borders]) {
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
    for (let step = 0; step <= steps; step += 1) {
      const column = Math.round((ax + (bx - ax) * step / steps - RELIEF_AREA.left) * perUnit);
      const row = Math.round((ay + (by - ay) * step / steps - RELIEF_AREA.top) * perUnit);
      for (let y = row - 8; y <= row + 8; y += 1) nearOutline.fill(1, y * shade.width + column - 8, y * shade.width + column + 9);
    }
  }
  return Array.from(region, (id, cell) => ({ id, cell })).filter(({ id, cell }) => id && !nearOutline[cell] && cell % 7 === 0 && Math.floor(cell / shade.width) % 7 === 0);
})();

test("the drawn terrain has exactly the colours that the shading rule allows", async ({ page }) => {
  await page.goto("/index.html");
  const pixels = await page.evaluate(async ({ map, cells, area, width, height }) => {
    const [{ createRelief }, { viewMatrix }] = await Promise.all([import(new URL("src/relief-gl.js", document.baseURI)), import(new URL("src/relief.js", document.baseURI))]);
    const images = await Promise.all(["height", "shade"].map(async (name) => {
      const image = new Image();
      image.src = `assets/national-relief-${name}.v1.png`;
      await image.decode();
      return image;
    }));
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) return null;
    const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const palette = ["empty", 1, 2, 3, 4, 5].map((step) => token(`--map-${step}`));
    const relief = createRelief(gl, { map, height: images[0], shade: images[1], palette, cyan: token("--cyan"), lime: token("--lime"), ink: token("--ink") });
    // One pixel for every shade cell, seen from straight above: height no longer moves anything.
    const view = viewMatrix({ x: area.left, y: area.top, width: area.width, height: area.height }, width, height);
    view.fill(0, 8, 10);
    return palette.map((_, density) => {
      relief.paint(new Map(map.regions.map(({ id }) => [id, density])));
      relief.draw(view);
      const frame = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, frame);
      return cells.map((cell) => [...frame.subarray(((height - 1 - Math.floor(cell / width)) * width + cell % width) * 4).subarray(0, 4)]);
    });
  }, { map, cells: samples.map(({ cell }) => cell), area: RELIEF_AREA, width: shade.width, height: shade.height });
  test.skip(!pixels && test.info().project.use.browserName !== "chromium", "WebGL2 is not available here");
  expect(samples.length).toBeGreaterThan(2_000);

  for (const [density, colour] of colours.entries()) {
    const differences = samples.map(({ cell }, index) => {
      const expected = shadeColour(colour, (shade.pixels[cell] - 128) / 127).map((channel) => channel * 255);
      return Math.max(Math.abs(pixels[density][index][3] - 255), ...expected.map((channel, at) => Math.abs(channel - pixels[density][index][at])));
    });
    expect(Math.max(...differences), `count step ${density}`).toBeLessThan(3);
  }
});
