import assert from "node:assert/strict";
import test from "node:test";

import { scenarioLines } from "../scripts/scenario-reporter.mjs";

/** The parts of a Playwright test that the report uses. */
const run = (browser, title, outcome = "expected", { file = "browser.e2e.mjs", expectedStatus = "passed" } = {}) => ({
  titlePath: () => ["", browser, file, ...title], outcome: () => outcome, expectedStatus,
});

test("each browser scenario is named once, under the browsers that passed it", () => {
  assert.deepEqual(scenarioLines([
    run("chromium", ["search finds a school"]), run("chromium", ["movement", "the map rests"]),
    run("webkit", ["search finds a school"]), run("webkit", ["movement", "the map rests"]),
  ]), [
    "browser.e2e.mjs: passed in chromium, webkit",
    "  search finds a school",
    "  movement › the map rests",
  ]);
});

test("a scenario that did not simply pass everywhere stands apart with what happened", () => {
  assert.deepEqual(scenarioLines([
    run("chromium", ["one"]), run("firefox", ["one"], "skipped", { expectedStatus: "skipped" }), run("webkit", ["one"], "flaky"),
    run("chromium", ["two"], "unexpected"), run("firefox", ["two"], "skipped"), run("webkit", ["two"]),
    run("chromium", ["one"], "expected", { file: "relief.e2e.mjs" }),
  ]), [
    "browser.e2e.mjs: passed in chromium; skipped in firefox; passed on a retry in webkit",
    "  one",
    "browser.e2e.mjs: failed in chromium; did not run in firefox; passed in webkit",
    "  two",
    "relief.e2e.mjs: passed in chromium",
    "  one",
  ]);
});
