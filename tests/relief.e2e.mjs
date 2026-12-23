import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { decodeGray } from "../scripts/gray-png.mjs";
import { lightness, mapColours, shadeColour } from "../scripts/relief-shading.mjs";
import { RELIEF_AREA, mapEdges, rasterize } from "../src/relief.js";

// These tests set the stored choice themselves.
test.use({ storageState: { cookies: [], origins: [] } });

/** Every map file that only the relief map needs. */
const RELIEF_FILES = ["src/relief-gl.js", "src/relief.js", "assets/national-relief-height.v1.png", "assets/national-relief-shade.v1.png"];
const stage = (page) => page.locator(".national-map-stage");
const toggle = (page) => page.locator("#map-view-toggle");
// Without a graphics processor a busy computer can need many seconds for the first frames.
const settling = { timeout: 30_000 };
const usesRelief = (page) => expect(stage(page)).toHaveAttribute("data-map-mode", "relief", settling);
/** Waits until the page has decided on the flat map. Its button stays hidden, not merely unlabelled, until then. */
async function usesFlat(page) {
  await expect(toggle(page)).not.toHaveAttribute("hidden", settling);
  await expect(toggle(page)).toHaveText("입체 지도로 보기");
  await expect(stage(page)).not.toHaveAttribute("data-map-mode");
}

/** Opens the home page with a stored choice of map, or with none, and returns the paths it requests. */
async function open(page, choice, address = "/index.html") {
  const requests = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname.slice(1)));
  if (choice) await page.addInitScript((value) => localStorage.getItem("map-view") ?? localStorage.setItem("map-view", value), choice);
  await page.goto(address);
  await expect(page.locator(".national-region")).toHaveCount(17);
  return requests;
}

/** Skips a browser that has no WebGL2 at all. Chromium always has a software version. */
async function needsWebGL2(page, browserName) {
  const available = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  if (browserName === "chromium") expect(available).toBe(true);
  test.skip(!available, "WebGL2 is not available here");
}

/** Colours on screen at map positions, as a visitor sees them. */
async function screenColours(page, places) {
  const picture = (await stage(page).screenshot()).toString("base64");
  return page.evaluate(async ({ picture, places }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${picture}`;
    await image.decode();
    const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const toScreen = document.querySelector("#national-map").getScreenCTM();
    const frame = document.querySelector(".national-map-stage").getBoundingClientRect();
    return places.map(([x, y]) => {
      const point = new DOMPoint(x, y).matrixTransform(toScreen);
      const [column, row] = [Math.round((point.x - frame.left) / frame.width * image.width), Math.round((point.y - frame.top) / frame.height * image.height)];
      return [...data.subarray((row * image.width + column) * 4).subarray(0, 3)];
    });
  }, { picture, places });
}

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

test("the drawn terrain has exactly the colours that the shading rule allows", async ({ page, browserName }) => {
  await page.goto("/index.html");
  await needsWebGL2(page, browserName);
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
  expect(samples.length).toBeGreaterThan(2_000);

  for (const [density, colour] of colours.entries()) {
    const differences = samples.map(({ cell }, index) => {
      const expected = shadeColour(colour, (shade.pixels[cell] - 128) / 127).map((channel) => channel * 255);
      return Math.max(Math.abs(pixels[density][index][3] - 255), ...expected.map((channel, at) => Math.abs(channel - pixels[density][index][at])));
    });
    expect(Math.max(...differences), `count step ${density}`).toBeLessThan(3);
  }
});

test("light along outlines makes no region look brighter than on the flat map", async ({ page, browserName }) => {
  await open(page, "flat");
  await needsWebGL2(page, browserName);
  await usesFlat(page);
  // Right up to the outlines, unlike the test above. A region that looks brighter seems to have more documents.
  const places = Array.from(rasterize(map.regions, 1), (id, cell) => ({ id, cell })).filter(({ id, cell }) => id && cell % 2 === 0);
  const regionLightness = async () => {
    const seen = await screenColours(page, places.map(({ cell }) => [RELIEF_AREA.left + cell % RELIEF_AREA.width + 0.5, RELIEF_AREA.top + Math.floor(cell / RELIEF_AREA.width) + 0.5]));
    const sums = map.regions.map(() => ({ light: 0, places: 0 }));
    for (const [index, colour] of seen.entries()) {
      const sum = sums[places[index].id - 1];
      sum.light += lightness(colour.map((channel) => channel / 255));
      sum.places += 1;
    }
    return sums.map(({ light, places }) => light / places);
  };
  const flat = await regionLightness();
  await toggle(page).click();
  await usesRelief(page);
  const relief = await regionLightness();
  const brighter = map.regions.map(({ id }, index) => ({ id, by: Math.round(relief[index] - flat[index]) }));
  // Two steps of the count scale are at least 10 apart. Darker is fine: on a phone the flat map's own outlines fill much of a small region.
  expect(brighter.filter(({ by }) => by >= 10)).toEqual([]);
});

test("without a stored choice every browser shows one complete map, relief or flat", async ({ page }) => {
  await open(page);
  // The button appears once the page has settled on one of the two.
  await expect(toggle(page)).toBeVisible(settling);
  const relief = await stage(page).getAttribute("data-map-mode") === "relief";
  await expect(toggle(page)).toHaveText(relief ? "평면 지도로 보기" : "입체 지도로 보기");
  await expect(page.locator("#relief-note")).toBeVisible({ visible: relief && await page.locator(".map-note").isVisible() });
  // Busan is the only region in the brightest step; Gangwon is in the darkest one with cases.
  const around = (x, y) => [-12, -4, 4, 12].flatMap((dy) => [-12, -4, 4, 12].map((dx) => [x + dx, y + dy]));
  const seen = (await screenColours(page, [[506, 518], ...around(430, 260), ...around(640, 330)])).map((colour) => lightness(colour.map((channel) => channel / 255)));
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const [busan, gangwon, sea] = [seen[0], mean(seen.slice(1, 17)), mean(seen.slice(17))];
  expect(busan).toBeGreaterThan(gangwon + 20);
  expect(gangwon).toBeGreaterThan(sea + 6);
});

test("the flat map comes first and relief files are requested only when they are wanted", async ({ page, browserName }) => {
  const requests = await open(page, "relief");
  await needsWebGL2(page, browserName);
  await usesRelief(page);
  for (const file of RELIEF_FILES) expect(requests.indexOf(file), file).toBeGreaterThan(requests.indexOf("data/national-map.v1.json"));

  await toggle(page).click();
  await usesFlat(page);
  requests.length = 0;
  await page.reload();
  await usesFlat(page);
  expect(requests.filter((path) => /relief-gl|national-relief/.test(path))).toEqual([]);
});

test("the button switches between the two maps and remembers the choice outside the address", async ({ page, browserName }) => {
  await open(page, "flat", "/index.html?region=busan&q=e");
  await needsWebGL2(page, browserName);
  await usesFlat(page);
  // On a phone the button waits behind the open list.
  if (!await toggle(page).isVisible()) await page.locator("#show-map").click();
  const address = page.url();
  const flat = page.locator('.national-region[data-region="busan"]');
  const styles = () => flat.evaluate((region) => {
    const { fill, fillOpacity } = getComputedStyle(region);
    return { fill, fillOpacity };
  });
  const before = await styles();
  expect(before.fillOpacity).toBe("1");
  await toggle(page).press("Enter");
  await usesRelief(page);
  await expect(toggle(page)).toHaveText("평면 지도로 보기");
  await expect(toggle(page)).toBeFocused();
  expect(await styles()).toEqual({ fill: before.fill, fillOpacity: "0" });
  expect((await toggle(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => localStorage.getItem("map-view"))).toBe("relief");
  expect(page.url()).toBe(address);
  await page.reload();
  await usesRelief(page);
});

for (const [name, prepare] of [
  ["WebGL2 is missing", (page) => page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === "webgl2" ? null : getContext.call(this, type, ...rest); };
  })],
  ["a terrain image cannot be loaded", (page) => page.route("**/national-relief-shade.v1.png", (route) => route.abort())],
  ["the drawing code cannot be loaded", (page) => page.route("**/src/relief-gl.js", (route) => route.abort())],
  ["the graphics driver draws nothing", (page) => page.addInitScript(() => { WebGL2RenderingContext.prototype.drawElements = () => {}; })],
]) {
  test(`the flat map stays, with an explanation, when ${name}`, async ({ page, browserName }) => {
    await prepare(page);
    await open(page, "relief");
    if (name !== "WebGL2 is missing") await needsWebGL2(page, browserName);
    await expect(page.locator("#relief-error")).toBeVisible();
    await expect(toggle(page)).toBeHidden();
    await expect(stage(page)).not.toHaveAttribute("data-map-mode");
    await expect(page.locator("#relief-note")).toBeHidden();
    await page.locator('[data-region-label-target="busan"]').click();
    await expect(page.locator("#region-select")).toHaveValue("busan");
  });
}

test("a slow device gets the flat map by default, but keeps a relief map that was asked for", async ({ page, browserName }) => {
  await page.addInitScript(() => {
    // Let a software renderer pass, then make every frame slow.
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (type, options) { return getContext.call(this, type, { ...options, failIfMajorPerformanceCaveat: false }); };
    const { drawElements } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.drawElements = function (...rest) {
      for (const end = performance.now() + 15; performance.now() < end;);
      return drawElements.apply(this, rest);
    };
  });
  await open(page);
  await needsWebGL2(page, browserName);
  await usesFlat(page);
  await expect(page.locator("#relief-error")).toBeHidden();
  await toggle(page).click();
  await usesRelief(page);
  await page.locator('[data-region-label-target="busan"]').click();
  await page.waitForTimeout(300);
  await usesRelief(page);
});

test("forced colours always show the flat map", async ({ page, browserName }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const requests = await open(page, "relief");
  await needsWebGL2(page, browserName);
  test.skip(!await page.evaluate(() => matchMedia("(forced-colors: active)").matches), "forced colours cannot be emulated here");
  await page.waitForLoadState("networkidle");
  await expect(stage(page)).not.toHaveAttribute("data-map-mode");
  await expect(toggle(page)).toBeHidden();
  expect(requests.filter((path) => /relief-gl|national-relief/.test(path))).toEqual([]);
  await page.emulateMedia({ forcedColors: "none" });
  await usesRelief(page);
  await page.emulateMedia({ forcedColors: "active" });
  await expect(stage(page)).not.toHaveAttribute("data-map-mode");
});

test("losing the graphics context shows the flat map until it is restored", async ({ page, browserName }) => {
  await open(page, "relief");
  await needsWebGL2(page, browserName);
  await usesRelief(page);
  await page.evaluate(() => {
    globalThis.contextLoss = document.querySelector(".relief-canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
    contextLoss.loseContext();
  });
  await expect(stage(page)).not.toHaveAttribute("data-map-mode");
  await expect(page.locator('.national-region[data-region="busan"]')).toHaveCSS("fill-opacity", "1");
  await page.evaluate(() => contextLoss.restoreContext());
  await usesRelief(page);
});

test("nothing is drawn while nothing changes", async ({ page, browserName }) => {
  await page.addInitScript(() => {
    const { drawElements } = WebGL2RenderingContext.prototype;
    globalThis.drawCalls = 0;
    WebGL2RenderingContext.prototype.drawElements = function (...rest) { globalThis.drawCalls += 1; return drawElements.apply(this, rest); };
  });
  await open(page, "relief");
  await needsWebGL2(page, browserName);
  await usesRelief(page);
  const settled = async () => {
    await page.waitForTimeout(300);
    const calls = await page.evaluate(() => drawCalls);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => drawCalls)).toBe(calls);
    return calls;
  };
  const first = await settled();
  expect(first).toBeGreaterThan(0);
  await page.locator('[data-region-label-target="jeonnam"]').click();
  await expect(page.locator("#region-select")).toHaveValue("jeonnam");
  expect(await settled()).toBeGreaterThan(first);
});

test("a map that a shared address leaves hidden on a sideways phone loads its terrain when it is shown", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const requests = await open(page, "relief", "/index.html?region=busan");
  await needsWebGL2(page, browserName);
  await expect(stage(page)).toBeHidden();
  await page.waitForLoadState("networkidle");
  expect(requests).toContain("src/map-view.js");
  expect(requests.filter((path) => /relief-gl|national-relief/.test(path))).toEqual([]);
  await page.locator("#show-map").click();
  await usesRelief(page);
});

test("a region stays lit while the pointer moves from its land onto its name", async ({ page, browserName }) => {
  await open(page, "relief");
  await needsWebGL2(page, browserName);
  await usesRelief(page);
  /** Colours across the northern outline of Gangwon with the pointer at a map position. */
  const outline = async (x, y) => {
    await page.mouse.move(...await page.locator("#national-map").evaluate((svg, [x, y]) => {
      const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
      return [point.x, point.y];
    }, [x, y]));
    await page.waitForTimeout(150);
    return JSON.stringify(await screenColours(page, Array.from({ length: 30 }, (_, step) => [400, 160 + step])));
  };
  const [away, land, name] = [await outline(700, 600), await outline(440, 290), await outline(410, 240)];
  expect(land).not.toBe(away);
  expect(name).toBe(land);
});

test("the relief map shows Dokdo, its label and the chosen region's light", async ({ page, browserName }) => {
  await open(page, "relief");
  await needsWebGL2(page, browserName);
  await usesRelief(page);
  const [dokdo] = map.places;
  const luminance = ([r, g, b]) => r + g + b;
  const [dot, sea] = await screenColours(page, [[dokdo.x, dokdo.y], [dokdo.x, dokdo.y + 60]]);
  expect(luminance(dot)).toBeGreaterThan(luminance(sea) + 150);
  await expect(page.locator("[data-place-label]")).toHaveText("독도");

  // Lime light stands on the northern outline of a chosen region, over what was dark sea.
  const above = async () => (await screenColours(page, [[400, 168]]))[0];
  const before = await above();
  await page.locator('[data-region-label-target="gangwon"]').click();
  await expect(page.locator('.national-region[data-region="gangwon"]')).toHaveClass(/is-selected/);
  await expect.poll(async () => {
    const [r, g, b] = (await above()).map((channel, index) => channel - before[index]);
    return r > 30 && g > 30 && b < g / 2;
  }).toBe(true);
});
