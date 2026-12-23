import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { decodeGray } from "../scripts/gray-png.mjs";
import { lightness, mapColours, shadeColour } from "../scripts/relief-shading.mjs";
import { RELIEF_AREA, mapEdges, rasterize } from "../src/relief.js";

// These tests set the stored choice themselves. Movement has its own tests at the end; the others look at still maps.
test.use({ storageState: { cookies: [], origins: [] }, contextOptions: { reducedMotion: "reduce" } });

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

/**
 * Counts frames and introductions from the start, and lets a tenth of a second pass with every frame, however long the
 * computer takes to draw it. Every look that Playwright takes at the page counts as a visitor's gesture, which would
 * cancel the introduction, so `gesture` says what the page should see instead. With `hold`, time stands still once the
 * introduction has begun, until it is ended.
 */
async function watch(page, { gesture = false, hold = false } = {}) {
  await page.addInitScript(({ gesture, hold }) => {
    Object.defineProperty(navigator, "userActivation", { value: { hasBeenActive: gesture } });
    let time = 0;
    performance.now = () => time;
    /** Frames drawn when the introduction began and when it ended. */
    globalThis.introduction = [];
    const tick = () => {
      if (!hold || introduction.length !== 1) time += 100;
      requestAnimationFrame(tick);
    };
    tick();
    globalThis.frames = 0;
    const { clear } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.clear = function (...rest) { globalThis.frames += 1; return clear.apply(this, rest); };
    new MutationObserver(() => introduction.push(frames)).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-introduction"] });
  }, { gesture, hold });
}

/** Waits until the browser has refreshed the screen 20 times without a new frame of the map. Returns the number of frames so far. */
const settled = (page) => page.evaluate(() => new Promise((resolve) => {
  let [seen, still] = [-1, 0];
  const look = () => {
    still = frames === seen ? still + 1 : 0;
    seen = frames;
    if (still === 20) resolve(frames);
    else requestAnimationFrame(look);
  };
  look();
}));

/** Where a map position is on the screen. */
const onScreen = (page, x, y) => page.locator("#national-map").evaluate((svg, [x, y]) => {
  const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
  return [point.x, point.y];
}, [x, y]);
/** Moves the pointer to a map position. */
const pointAt = async (page, x, y) => page.mouse.move(...await onScreen(page, x, y));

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

/** Mean lightness of each region on screen, right up to its outlines. A few spots would not do: relief has dark slopes. */
async function regionLightness(page) {
  const places = Array.from(rasterize(map.regions, 1), (id, cell) => ({ id, cell })).filter(({ id, cell }) => id && cell % 2 === 0);
  const seen = await screenColours(page, places.map(({ cell }) => [RELIEF_AREA.left + cell % RELIEF_AREA.width + 0.5, RELIEF_AREA.top + Math.floor(cell / RELIEF_AREA.width) + 0.5]));
  const sums = map.regions.map(() => ({ light: 0, places: 0 }));
  for (const [index, colour] of seen.entries()) {
    const sum = sums[places[index].id - 1];
    sum.light += lightness(colour.map((channel) => channel / 255));
    sum.places += 1;
  }
  return Object.fromEntries(sums.map(({ light, places }, index) => [map.regions[index].id, light / places]));
}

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

test("the sea fades out before its far edge, which the introduction brings into view", async ({ page, browserName }) => {
  await page.goto("/index.html");
  await needsWebGL2(page, browserName);
  const seen = await page.evaluate(async (map) => {
    const [{ createRelief }, { viewMatrix, CLIFF }] = await Promise.all([import(new URL("src/relief-gl.js", document.baseURI)), import(new URL("src/relief.js", document.baseURI))]);
    // The stage of a phone.
    const [width, height] = [390, 480];
    const gl = Object.assign(document.createElement("canvas"), { width, height }).getContext("webgl2", { antialias: false });
    const flat = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
    const relief = createRelief(gl, { map, height: flat, shade: flat, palette: Array(6).fill("#123456"), cyan: "#42d9f3", lime: "#c8ff2e", ink: "#ffffff" });
    const { x, y, width: across, height: down } = document.querySelector("#national-map").viewBox.baseVal;
    const view = viewMatrix({ x, y, width: across, height: down }, width, height, { swoop: 1 });
    relief.draw(view);
    const frame = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, frame);
    /** Light on the sea at a map position, or nothing outside the stage. */
    const light = (x, y) => {
      const [right, up, , size] = [0, 1, 2, 3].map((axis) => view[axis] * x + view[4 + axis] * y - view[8 + axis] * CLIFF + view[12 + axis]);
      const [column, row] = [right, up].map((value, axis) => Math.floor((value / size + 1) / 2 * [width, height][axis]));
      return column >= 0 && column < width && row >= 0 && row < height ? [frame[(row * width + column) * 4 + 3]] : [];
    };
    const row = (y) => Array.from({ length: 1900 }, (_, step) => light(2 * step - 1500, y)).flat();
    return { edge: row(-885), inside: row(-450) };
  }, map);
  expect(seen.edge.length).toBeGreaterThan(100);
  expect(Math.max(...seen.inside)).toBeGreaterThan(30);
  expect(Math.max(...seen.edge)).toBeLessThan(5);
});

test("light along outlines makes no region look brighter than on the flat map", async ({ page, browserName }) => {
  await open(page, "flat");
  await needsWebGL2(page, browserName);
  await usesFlat(page);
  // A region that looks brighter seems to have more documents.
  const flat = await regionLightness(page);
  await toggle(page).click();
  await usesRelief(page);
  const relief = await regionLightness(page);
  const brighter = map.regions.map(({ id }) => ({ id, by: Math.round(relief[id] - flat[id]) }));
  // Two steps of the count scale are at least 10 apart. Darker is fine: on a phone the flat map's own outlines fill much of a small region.
  expect(brighter.filter(({ by }) => by >= 10)).toEqual([]);
});

// The page times its first frames to choose a map. A fixed clock keeps this computer's speed from deciding what is tested.
for (const [device, frame] of [["fast", 0], ["slow", 1000]]) test(`without a stored choice a ${device} device shows one complete map`, async ({ page }) => {
  await page.addInitScript((frame) => {
    let time = 0;
    performance.now = () => time += frame;
  }, frame);
  await open(page);
  // The button appears once the page has settled on one of the two. Even a fast device gets the flat map where WebGL2 is missing or declined.
  await expect(toggle(page)).toBeVisible(settling);
  const relief = await stage(page).getAttribute("data-map-mode") === "relief";
  if (device === "slow") expect(relief).toBe(false);
  await expect(toggle(page)).toHaveText(relief ? "평면 지도로 보기" : "입체 지도로 보기");
  await expect(page.locator("#relief-note")).toBeVisible({ visible: relief && await page.locator(".map-note").isVisible() });
  // Busan is the only region in the brightest step; Gangwon is in the darkest one with cases.
  const { busan, gangwon } = await regionLightness(page);
  const spots = [-12, -4, 4, 12].flatMap((dy) => [-12, -4, 4, 12].map((dx) => [640 + dx, 330 + dy]));
  const sea = Math.max(...(await screenColours(page, spots)).map((colour) => lightness(colour.map((channel) => channel / 255))));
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

test("the map stays where it is when the relief takes over", async ({ page, browserName }) => {
  await open(page, "flat");
  await needsWebGL2(page, browserName);
  await usesFlat(page);
  /** Two places of the map on the page. A press on the button can scroll a sideways phone. */
  const corners = async () => {
    const scrolled = await page.evaluate(() => scrollY);
    return [await onScreen(page, 0, 0), await onScreen(page, 800, 800)].flatMap(([x, y]) => [Math.round(x), Math.round(y + scrolled)]);
  };
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [844, 390], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const flat = await corners();
    await toggle(page).click();
    await usesRelief(page);
    expect(await corners(), `${width} by ${height}`).toEqual(flat);
    await toggle(page).click();
    await usesFlat(page);
  }
});

test("a sideways phone says what the heights mean", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, "relief");
  await needsWebGL2(page, browserName);
  await usesRelief(page);
  await expect(page.locator("#relief-note")).toBeVisible();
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
    const explanation = page.locator("#relief-error");
    await expect(explanation).toBeVisible();
    expect(await explanation.evaluate((text) => {
      const { left, top, width, height } = text.getBoundingClientRect();
      return [0.02, 0.2, 0.4, 0.6, 0.98].filter((share) => document.elementFromPoint(left + share * width, top + height / 2) !== text);
    }), "covered parts").toEqual([]);
    await expect(toggle(page)).toBeHidden();
    await expect(stage(page)).not.toHaveAttribute("data-map-mode");
    await expect(page.locator("#relief-note")).toBeHidden();
    await page.locator('[data-region-label-target="busan"]').click();
    await expect(page.locator("#region-select")).toHaveValue("busan");
  });
}

test("a press on the button that cannot be fulfilled leads to the explanation", async ({ page, browserName }) => {
  await page.route("**/national-relief-shade.v1.png", (route) => route.abort());
  await open(page, "flat");
  await needsWebGL2(page, browserName);
  await usesFlat(page);
  await toggle(page).press("Enter");
  await expect(page.locator("#relief-error")).toBeFocused();
});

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
    await pointAt(page, x, y);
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

test.describe("movement", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  /** Changes the preference and waits until the open page has heard of it. */
  async function prefersLessMotion(page) {
    const query = await page.evaluateHandle(() => matchMedia("(prefers-reduced-motion: reduce)"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => query.evaluate(({ matches }) => matches)).toBe(true);
  }
  /** Inland places in the mountains of Gangwon. */
  const mountains = Array.from({ length: 40 }, (_, step) => [400 + step, 280]);

  test("the first visit introduces the relief map once and then rests", async ({ page, browserName }) => {
    await watch(page);
    await open(page, "relief");
    await needsWebGL2(page, browserName);
    await usesRelief(page);
    const frames = await settled(page);
    const [begin, end, ...more] = await page.evaluate(() => introduction);
    expect(more).toEqual([]);
    // Names are away for most of the 15 frames.
    expect(end - begin).toBeGreaterThan(8);
    expect(end - begin).toBeLessThan(15);
    expect(frames).toBeGreaterThanOrEqual(end);
    await expect(stage(page)).not.toHaveAttribute("data-introduction");
    await expect(page.locator(".map-labels")).toHaveCSS("opacity", "1");

    await page.reload();
    await usesRelief(page);
    await settled(page);
    expect(await page.evaluate(() => introduction)).toEqual([]);
  });

  test("anything that a visitor does ends the introduction with the next frame", async ({ page, browserName }) => {
    for (const type of ["pointerdown", "keydown", "wheel"]) {
      // Every tab is a first visit.
      const tab = await page.context().newPage();
      await watch(tab);
      await tab.addInitScript((type) => {
        new MutationObserver((_, observer) => {
          observer.disconnect();
          document.body.dispatchEvent(new Event(type, { bubbles: true }));
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-introduction"] });
      }, type);
      await open(tab, "relief");
      await needsWebGL2(tab, browserName);
      await usesRelief(tab);
      await settled(tab);
      const [begin, end] = await tab.evaluate(() => introduction);
      expect(end - begin, type).toBe(1);
      await tab.close();
    }
  });

  test("a press on the map ends the introduction without choosing a region", async ({ page, browserName, hasTouch }) => {
    await watch(page, { hold: true });
    await open(page, "relief");
    await needsWebGL2(page, browserName);
    await expect(stage(page)).toHaveAttribute("data-introduction", "", settling);
    // The land is elsewhere at this moment, so nobody can mean the region whose click area is here.
    const press = async () => {
      const place = await onScreen(page, 430, 260);
      await (hasTouch ? page.touchscreen.tap(...place) : page.mouse.click(...place));
    };
    await press();
    await expect(stage(page)).not.toHaveAttribute("data-introduction");
    await expect(page.locator("#region-select")).toHaveValue("");
    expect(new URL(page.url()).search).toBe("");
    await press();
    await expect(page.locator("#region-select")).toHaveValue("gangwon");
  });

  test("names come back with the flat map when the graphics context is lost during the introduction", async ({ page, browserName }) => {
    await watch(page, { hold: true });
    await open(page, "relief");
    await needsWebGL2(page, browserName);
    await expect(page.locator(".map-labels")).toHaveCSS("opacity", "0", settling);
    await page.evaluate(() => document.querySelector(".relief-canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await expect(stage(page)).not.toHaveAttribute("data-map-mode");
    await expect(page.locator(".map-labels")).toHaveCSS("opacity", "1");
  });

  for (const [name, address, options, prepare] of [
    ["the address names a region", "/index.html?region=busan", {}, () => {}],
    ["the visitor prefers less motion", "/index.html", {}, (page) => page.emulateMedia({ reducedMotion: "reduce" })],
    ["the visitor has already started", "/index.html", { gesture: true }, () => {}],
    ["the tab is in the background", "/index.html", {}, (page) => page.addInitScript(() => Object.defineProperty(document, "hidden", { value: true }))],
  ]) {
    test(`there is no introduction when ${name}`, async ({ page, browserName }) => {
      await prepare(page);
      await watch(page, options);
      await open(page, "relief", address);
      await needsWebGL2(page, browserName);
      await usesRelief(page);
      expect(await settled(page)).toBeGreaterThan(0);
      expect(await page.evaluate(() => introduction)).toEqual([]);
    });
  }

  test("the button lowers and raises the terrain, and light on an outline grows", async ({ page, browserName }) => {
    await watch(page, { gesture: true });
    await open(page, "relief");
    await needsWebGL2(page, browserName);
    await usesRelief(page);
    let frames = await settled(page);
    /** Frames that an action causes until the map rests again. */
    const drawnBy = async (action) => {
      const before = frames;
      await action();
      frames = await settled(page);
      return frames - before;
    };
    const lower = async () => { await toggle(page).press("Enter"); await usesFlat(page); };
    const raise = async () => { await toggle(page).press("Enter"); await usesRelief(page); };
    /** The pointer enters a region without moving, so that the view does not lean. */
    const enter = (region) => () => page.locator(`.national-region[data-region="${region}"]`).dispatchEvent("pointerover");

    expect(await drawnBy(enter("gangwon"))).toBe(4);
    expect(await drawnBy(lower)).toBeGreaterThan(3);
    await expect(page.locator(".relief-canvas")).toBeHidden();
    expect(await drawnBy(enter("jeonnam")), "a hidden map").toBe(0);
    expect(await drawnBy(raise)).toBeGreaterThan(5);
    await expect(page.locator(".relief-canvas")).toBeVisible();

    await prefersLessMotion(page);
    expect(await drawnBy(enter("gangwon"))).toBe(1);
    expect(await drawnBy(lower)).toBe(0);
    expect(await drawnBy(raise)).toBeLessThan(5);
  });

  test("pressing the button again while the terrain sinks turns it round where it is", async ({ page, browserName }) => {
    await watch(page, { gesture: true });
    await open(page, "relief");
    await needsWebGL2(page, browserName);
    await usesRelief(page);
    await settled(page);
    await page.evaluate(async () => {
      // How far each frame moves a unit of height up the screen.
      globalThis.heights = [];
      const { uniformMatrix4fv } = WebGL2RenderingContext.prototype;
      WebGL2RenderingContext.prototype.uniformMatrix4fv = function (...rest) { heights.push(rest[2][9]); return uniformMatrix4fv.apply(this, rest); };
      const button = document.querySelector("#map-view-toggle");
      button.click();
      await new Promise(requestAnimationFrame);
      button.click();
    });
    await settled(page);
    const heights = await page.evaluate(() => globalThis.heights);
    const full = Math.max(...heights);
    expect(heights.at(-1)).toBe(full);
    // A fifth of the time takes the terrain about half the way down. From there it rises again.
    expect(Math.min(...heights) / full).toBeGreaterThan(0.4);
    expect(Math.min(...heights) / full).toBeLessThan(0.6);
  });

  test("mountains lean with the pointer, but not for a visitor who prefers less motion", async ({ page, browserName }) => {
    await watch(page, { gesture: true });
    await open(page, "relief");
    await needsWebGL2(page, browserName);
    await usesRelief(page);
    /** The mountains with the pointer over the sea, west or east of the land. */
    const seen = async (x) => {
      await pointAt(page, x, 470);
      await settled(page);
      return JSON.stringify(await screenColours(page, mountains));
    };
    const [west, east] = [await seen(40), await seen(790)];
    expect(west).not.toBe(east);
    expect(await seen(40)).toBe(west);
    // The view does not stay tipped when the pointer leaves while the flat map is shown.
    await toggle(page).press("Enter");
    await usesFlat(page);
    await page.mouse.move(0, 0);
    await toggle(page).press("Enter");
    await usesRelief(page);
    await settled(page);
    const alone = JSON.stringify(await screenColours(page, mountains));
    await prefersLessMotion(page);
    const upright = await seen(790);
    expect(upright).not.toBe(west);
    expect(alone).toBe(upright);
    const frames = await settled(page);
    expect(await seen(40)).toBe(upright);
    expect(await settled(page)).toBe(frames);
  });
});
