import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

import { evidenceBytes, overBudget, pageWeight } from "../scripts/check-budgets.mjs";

const gzip = (text) => gzipSync(text).length;

async function site(files, run) {
  const root = await mkdtemp(join(tmpdir(), "esports-budget-"));
  try {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), text);
    }
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("a page weighs everything its first view downloads, once", async () => {
  const files = {
    "research/index.html": `<link rel="stylesheet" href="../styles/a.css"><link rel="icon" href="../assets/icon.png">
      <img src="../assets/logo.png"><img src="../assets/logo.png"><script type="module" src="../src/page.js"></script>`,
    "styles/a.css": `@font-face { src: url("fonts/a.woff2") format("woff2"); }`,
    "styles/fonts/a.woff2": "font-bytes",
    "assets/logo.png": "logo-bytes!",
    "assets/icon.png": "not part of the page",
    "src/page.js": `import { a } from "./a.js";\nimport {\n  b,\n} from "./b.js";\n`,
    "src/a.js": `import "./b.js";\nexport { c } from "./c.js";\n`,
    "src/b.js": "export const b = 1;\n",
    "src/c.js": "export const c = 1;\n",
    "src/unused.js": "export const unused = 1;\n",
    "data/site.json": `{"entries":[]}`,
  };
  await site(files, async (root) => {
    const weight = await pageWeight(root, "research/index.html", ["data/site.json"]);
    assert.deepEqual(weight, {
      document: gzip(files["research/index.html"]),
      scripts: ["src/page.js", "src/a.js", "src/b.js", "src/c.js"].reduce((sum, path) => sum + gzip(files[path]), 0),
      styles: gzip(files["styles/a.css"]),
      fonts: "font-bytes".length,
      images: "logo-bytes!".length,
      data: gzip(files["data/site.json"]),
      later_scripts: 0,
      later_images: 0,
    });
  });
});

test("code and images that arrive after the first view are weighed apart from it", async () => {
  const files = {
    "index.html": `<script type="module" src="src/page.js"></script>`,
    "src/page.js": `import "./a.js";\n/** @type {typeof import("./types.js")} */\nexport const later = () => import("./later.js");\n`,
    "src/a.js": "export const a = 1;\n",
    "src/later.js": `import "./a.js";\nimport "./b.js";\nexport const load = () => Promise.all([import("./deeper.js")]);\n`,
    "src/b.js": "export const b = 1;\n",
    "src/deeper.js": "export const deeper = 1;\n",
    "assets/terrain.png": "terrain-bytes",
  };
  await site(files, async (root) => {
    const weight = await pageWeight(root, "index.html", [], ["assets/terrain.png"]);
    assert.equal(weight.scripts, gzip(files["src/page.js"]) + gzip(files["src/a.js"]));
    assert.equal(weight.later_scripts, gzip(files["src/later.js"]) + gzip(files["src/b.js"]) + gzip(files["src/deeper.js"]));
    assert.equal(weight.later_images, "terrain-bytes".length);
  });
});

test("a missing first-view file fails instead of counting as zero", async () => {
  await site({ "index.html": `<script type="module" src="src/gone.js"></script>` }, async (root) => {
    await assert.rejects(pageWeight(root, "index.html"), /ENOENT/);
  });
});

test("only groups above their limit are reported, and an unlimited group is an error", () => {
  assert.deepEqual(overBudget({ scripts: 10, styles: 5 }, { scripts: 10, styles: 5 }), []);
  assert.deepEqual(overBudget({ scripts: 11, styles: 5 }, { scripts: 10, styles: 5 }), ["scripts: 11 bytes, limit 10"]);
  assert.throws(() => overBudget({ scripts: 1, styles: 5 }, { scripts: 10 }), /No limit is set for styles/);
});

test("review evidence is measured on the files the release coordinator sends", async () => {
  const [{ review_evidence: evidence }, coordinator] = await Promise.all([
    readFile("config/performance-budgets.v1.json", "utf8").then(JSON.parse), readFile("automation/astra-release.py", "utf8"),
  ]);
  const list = (source) => [...source.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(evidence.patterns, list(coordinator.match(/patterns = \[([^\]]+)\]/)[1]));
  assert.deepEqual(evidence.files, list(coordinator.match(/for p in \[([^\]]+)\]/)[1]));
  assert.ok(evidence.max_bytes < Number(coordinator.match(/len\(bundle\.encode\(\)\) > (\d+)/)[1]));
});

test("review evidence counts escaped text and compact JSON", async () => {
  await site({ "index.html": `<p class="a">\n가</p>`, "data/site.json": `{ "a": 1 }`, "src/a.js": "1\n", "src/deep/b.js": "2\n" }, async (root) => {
    const files = { "index.html": `<p class="a">\n가</p>`, "data/site.json": { a: 1 }, "src/a.js": "1\n" };
    assert.equal(await evidenceBytes(root, { files: ["index.html", "data/site.json"], patterns: ["src/*.js"], log_bytes: 7 }), Buffer.byteLength(JSON.stringify(files)) + 7);
  });
});
