import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { decodeGray, encodeGray } from "../scripts/gray-png.mjs";
import { projectPosition } from "../scripts/projection.mjs";
import { lightness, mapColours, shadeColour } from "../scripts/relief-shading.mjs";
import { mapMode } from "../src/map-view.js";
import { LEAN, createMotion, evenly, introduction } from "../src/relief-motion.js";
import { INLAND, LIFT, RELIEF_AREA, SEA_AREA, landCells, mapEdges, rasterize, seaLight, viewMatrix } from "../src/relief.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const map = JSON.parse(await read("data/national-map.v1.json"));
const colours = mapColours((await read("styles/tokens.css")).toString());
const DOKDO = projectPosition([131.867, 37.241], map.projection);

/** The box app.js fits around outlines and labels, and stage sizes from a small phone to a large monitor. */
const VIEW_BOX = { x: -2, y: 134.3, width: 837, height: 631.4 };
const STAGES = [[1390, 509], [390, 520], [284, 340], [2400, 1100]];

const onScreen = (matrix, [x, y, z], [width, height]) => {
  const [cx, cy, , cw] = [0, 1, 2, 3].map((row) => matrix[row] * x + matrix[4 + row] * y + matrix[8 + row] * z + matrix[12 + row]);
  return [(cx / cw + 1) / 2 * width, (1 - cy / cw) / 2 * height];
};

test("the flat map is used when relief is impossible, unwanted or too costly", () => {
  const ready = { available: true, forcedColours: false, choice: null, saveData: false, moreContrast: false, slow: false };
  for (const [change, expected] of [
    [{}, "relief"],
    [{ available: false }, "flat"],
    [{ forcedColours: true }, "flat"],
    [{ saveData: true }, "flat"],
    [{ moreContrast: true }, "flat"],
    [{ slow: true }, "flat"],
    [{ choice: "flat" }, "flat"],
    [{ choice: "something else" }, "relief"],
    // Cost does not overrule a visitor who asked for relief; only what the device cannot do does.
    [{ choice: "relief", saveData: true, moreContrast: true, slow: true }, "relief"],
    [{ choice: "relief", available: false }, "flat"],
    [{ choice: "relief", forcedColours: true }, "flat"],
  ]) assert.equal(mapMode({ ...ready, ...change }), expected, JSON.stringify(change));
});

test("grey PNG files survive a round trip", () => {
  const pixels = Uint8Array.from({ length: 35 }, (_, index) => (index * 71) % 256);
  assert.deepEqual(decodeGray(encodeGray(7, 5, pixels)), { width: 7, height: 5, pixels });
});

test("lightness follows CIE L*", () => {
  const grey = (value) => Math.round(lightness([value, value, value].map((channel) => channel / 255)) * 100) / 100;
  assert.deepEqual([0, 119, 255].map(grey), [0, 50.03, 100]);
});

test("ground level lands exactly where the SVG map draws it, Dokdo included", () => {
  for (const stage of STAGES) {
    const matrix = viewMatrix(VIEW_BOX, ...stage);
    // preserveAspectRatio="xMidYMid meet"
    const scale = Math.min(stage[0] / VIEW_BOX.width, stage[1] / VIEW_BOX.height);
    for (const [x, y] of [[VIEW_BOX.x, VIEW_BOX.y], [18, 154.3], [300, 745.7], DOKDO]) {
      const expected = [(stage[0] - VIEW_BOX.width * scale) / 2 + (x - VIEW_BOX.x) * scale, (stage[1] - VIEW_BOX.height * scale) / 2 + (y - VIEW_BOX.y) * scale];
      const actual = onScreen(matrix, [x, y, 0], stage);
      assert.ok(Math.hypot(actual[0] - expected[0], actual[1] - expected[1]) < 0.01, `${stage}: ${actual} instead of ${expected}`);
      const raised = onScreen(matrix, [x, y, 10], stage);
      assert.ok(Math.abs(raised[0] - actual[0]) < 0.01 && Math.abs(actual[1] - raised[1] - 10 * scale) < 0.01, "height moves a point straight up");
    }
  }
});

test("the highest summit stays within 20px of its click area on a laptop screen, however the view leans", async () => {
  const { pixels } = decodeGray(await read("assets/national-relief-height.v1.png"));
  const summit = (pixels.reduce((highest, value) => Math.max(highest, value), 0) / 255) ** 2;
  assert.ok(summit > 0.75, "Hallasan should be near the top of the height range");
  for (const [across, down] of [[0, 0], [1, 1], [-1, 1], [1, -1]]) {
    const matrix = viewMatrix(VIEW_BOX, ...STAGES[0], { lean: [across * LEAN[0], down * LEAN[1]] });
    const [ground, top] = [0, summit * LIFT].map((height) => onScreen(matrix, [228, 722, height], STAGES[0]));
    assert.ok(Math.hypot(top[0] - ground[0], top[1] - ground[1]) < 20, `leaning ${across}, ${down}`);
  }
});

test("rising and leaning move heights only, so the ground stays under its names", () => {
  const [stage] = STAGES;
  const still = viewMatrix(VIEW_BOX, ...stage);
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const place of [[18, 154.3], [300, 745.7], DOKDO]) {
    const ground = onScreen(still, [...place, 0], stage);
    for (const pose of [{ rise: 0 }, { rise: 0.4 }, { lean: LEAN }, { rise: 0.7, lean: LEAN.map((value) => -value) }]) {
      assert.ok(distance(onScreen(viewMatrix(VIEW_BOX, ...stage, pose), [...place, 0], stage), ground) < 0.01, JSON.stringify(pose));
    }
    assert.ok(distance(onScreen(viewMatrix(VIEW_BOX, ...stage, { rise: 0 }), [...place, LIFT], stage), ground) < 0.01, "sunken terrain is flat");
  }
});

test("the introduction starts on the flat map, ends on the still view and never loses land from sight", async () => {
  assert.deepEqual(introduction(0), { rise: 0, swoop: 0 });
  assert.deepEqual(introduction(1), { rise: 1, swoop: 0 });
  const poses = Array.from({ length: 41 }, (_, step) => introduction(step / 40));
  const swoops = poses.map(({ swoop }) => swoop);
  assert.ok(Math.max(...swoops) > 0.95, "the camera should really come down");
  // With 1.5 seconds in all, that takes about half a second: a tenth of the time must not be enough.
  assert.ok(introduction(0.1).swoop < 0.5, "the camera should not drop at once");
  assert.ok(swoops.every((swoop, step) => step === 0 || Math.abs(swoop - swoops[step - 1]) < 0.15), "the camera should not jump");
  const { width, pixels } = decodeGray(await read("assets/national-relief-height.v1.png"));
  const perUnit = width / RELIEF_AREA.width;
  const land = [
    ...mapEdges(map.regions).coast.map(({ ax, ay }) => [ax, ay, 0]),
    ...Array.from(pixels, (value, cell) => [RELIEF_AREA.left + (cell % width) / perUnit, RELIEF_AREA.top + Math.floor(cell / width) / perUnit, (value / 255) ** 2 * LIFT]).filter(([, , height]) => height > 4),
  ];
  for (const stage of STAGES) {
    const lost = poses.filter((pose) => {
      const matrix = viewMatrix(VIEW_BOX, ...stage, pose);
      return !land.every((place) => {
        const [x, y] = onScreen(matrix, place, stage);
        return x > 0 && x < stage[0] && y > 0 && y < stage[1];
      });
    });
    assert.deepEqual(lost, [], `${stage} stage`);
  }
});

test("a movement turns round without a jump, rests at its target and can be cut short", () => {
  const motion = createMotion();
  assert.equal(motion.value("rise", 0), 0);
  assert.equal(motion.move("rise", 1, 1000, 400), true);
  assert.equal(motion.value("rise", 1000), 0);
  const [early, later] = [1100, 1200].map((time) => motion.value("rise", time));
  assert.ok(0 < early && early < later && later < 1);
  // The same target again changes nothing.
  assert.equal(motion.move("rise", 1, 1100, 400), false);
  assert.equal(motion.value("rise", 1200), later);
  motion.move("rise", 0, 1200, 400);
  assert.equal(motion.value("rise", 1200), later);
  assert.deepEqual([1599, 1600].map((time) => motion.moving(time)), [true, false]);
  assert.equal(motion.value("rise", 1600), 0);

  motion.move("rise", 1, 2000, 400);
  motion.move("light", 1, 2000, 0);
  assert.equal(motion.value("light", 2000), 1);
  assert.equal(motion.moving(2100), true);
  motion.settle();
  assert.equal(motion.value("rise", 2100), 1);
  assert.equal(motion.moving(2100), false);

  motion.move("introduction", 1, 3000, 1000, evenly);
  assert.deepEqual([3000, 3250, 3500, 4000].map((time) => motion.value("introduction", time)), [0, 0.25, 0.5, 1]);
});

test("every coast is closed, both Dokdo islets have one and landlocked regions have none", () => {
  const { coast, borders } = mapEdges(map.regions);
  const corners = new Map();
  for (const { ax, ay, bx, by } of coast) {
    corners.set(`${ax},${ay}`, (corners.get(`${ax},${ay}`) ?? 0) + 1);
    corners.set(`${bx},${by}`, (corners.get(`${bx},${by}`) ?? 0) - 1);
  }
  assert.ok([...corners.values()].every((balance) => balance === 0));
  assert.ok(borders.length > 500);

  const [eastern, western] = [coast.filter(({ ax }) => ax >= 805), coast.filter(({ ax }) => ax > 800 && ax < 805)];
  assert.ok(eastern.length >= 4 && western.length >= 4);
  for (const landlocked of ["seoul", "sejong", "daejeon", "daegu", "gwangju", "chungbuk"]) {
    assert.equal(coast.filter(({ region }) => region === landlocked).length, 0, landlocked);
  }
});

test("terrain cells cover all land, down to islets smaller than a cell", () => {
  const cells = landCells(map.regions, 0.4);
  const at = (x, y, perUnit) => Math.floor((y - RELIEF_AREA.top) * perUnit) * RELIEF_AREA.width * perUnit + Math.floor((x - RELIEF_AREA.left) * perUnit);
  assert.equal(cells[at(...DOKDO, 0.4)], 1);
  const columns = RELIEF_AREA.width * 2;
  let land = 0;
  rasterize(map.regions, 2).forEach((region, index) => {
    if (!region) return;
    land += 1;
    assert.equal(cells[at(RELIEF_AREA.left + (index % columns + 0.5) / 2, RELIEF_AREA.top + (Math.floor(index / columns) + 0.5) / 2, 0.4)], 1);
  });
  assert.ok(land > 400_000);
  assert.ok(cells.reduce((sum, cell) => sum + cell, 0) / 0.4 ** 2 < 1.4 * land / 2 ** 2, "open sea should not be meshed");
});

test("outlines leave room for coastal light inside the terrain images", () => {
  for (const { ax, ay } of mapEdges(map.regions).coast) {
    assert.ok(ax - RELIEF_AREA.left > 8 && RELIEF_AREA.left + RELIEF_AREA.width - ax > 8);
    assert.ok(ay - RELIEF_AREA.top > 8 && RELIEF_AREA.top + RELIEF_AREA.height - ay > 8);
    assert.ok(Math.hypot(ax - INLAND[0], ay - INLAND[1]) > 60, "the check for drawn land needs a place far from the coast");
  }
});

test("light on the water is strongest at the shore and gone before the edge of its image", () => {
  const { columns, rows, light } = seaLight(map.regions);
  assert.equal(light.length, columns * rows);
  const at = (x, y) => light[Math.floor((y - SEA_AREA.top) / SEA_AREA.height * rows) * columns + Math.floor((x - SEA_AREA.left) / SEA_AREA.width * columns)];
  // Eastwards from the coast near Uljin.
  const offshore = [545, 560, 575, 600, 650].map((x) => at(x, 340));
  assert.ok(offshore[0] > 60 && offshore.at(-1) < 8, `${offshore}`);
  assert.deepEqual(offshore, [...offshore].sort((a, b) => b - a));
  assert.ok(at(...DOKDO) > 0, "Dokdo has light of its own");
  light.forEach((value, index) => {
    const [column, row] = [index % columns, Math.floor(index / columns)];
    if (!column || !row || column === columns - 1 || row === rows - 1) assert.equal(value, 0);
  });
});

test("terrain shading never reaches a neighbouring count colour and keeps equal counts equally bright", async () => {
  const { width, height, pixels } = decodeGray(await read("assets/national-relief-shade.v1.png"));
  const perUnit = width / RELIEF_AREA.width;
  assert.equal(height, RELIEF_AREA.height * perUnit);
  const region = rasterize(map.regions, perUnit);
  const flat = colours.map(lightness);
  for (const [count, colour] of colours.entries()) {
    const shaded = Float64Array.from({ length: 256 }, (_, value) => lightness(shadeColour(colour, (value - 128) / 127)));
    const sums = map.regions.map(() => ({ total: 0, texels: 0 }));
    let [darkest, brightest] = [Infinity, -Infinity];
    region.forEach((id, index) => {
      if (!id) return;
      const value = shaded[pixels[index]];
      sums[id - 1].total += value;
      sums[id - 1].texels += 1;
      darkest = Math.min(darkest, value);
      brightest = Math.max(brightest, value);
    });
    assert.ok(darkest > (flat[count - 1] ?? -1) + 1 && brightest < (flat[count + 1] ?? 101) - 1, `step ${count}: ${darkest}–${brightest} against ${flat}`);
    for (const [index, { total, texels }] of sums.entries()) {
      assert.ok(Math.abs(total / texels - flat[count]) < 0.6, `step ${count}, ${map.regions[index].id}: mean ${total / texels}, flat ${flat[count]}`);
    }
  }
});
