import assert from "node:assert/strict";
import test from "node:test";

import { pickPython } from "../scripts/run-python.mjs";

test("the default interpreter is kept when it has the operations dependencies", () => {
  assert.equal(pickPython(["python3", "python3.14"], () => true), "python3");
});

test("an interpreter without the dependencies is skipped for one that has them", () => {
  assert.equal(pickPython(["python3", "python3.14", "python3.11"], (command) => command === "python3.14"), "python3.14");
});

test("no suitable interpreter stops the suite and says how to install one", () => {
  assert.throws(() => pickPython(["python3"], () => false), /jsonschema.*\.\[operations\]/s);
});
