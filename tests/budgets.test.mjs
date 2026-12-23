import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

import { overBudget, pageScripts, pageWeight, reviewCharacters } from "../scripts/check-budgets.mjs";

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
  assert.deepEqual(overBudget({ scripts: 11, styles: 5 }, { scripts: 10, styles: 5 }), ["scripts: 11, limit 10"]);
  assert.throws(() => overBudget({ scripts: 1, styles: 5 }, { scripts: 10 }), /No limit is set for styles/);
});

test("every published script belongs to a page", async () => {
  const { pages } = JSON.parse(await readFile("config/performance-budgets.v1.json", "utf8"));
  const used = (await Promise.all(Object.keys(pages).map((page) => pageScripts(".", page)))).flatMap(({ every }) => every);
  const published = (await readdir("src")).filter((name) => name.endsWith(".js")).map((name) => `src/${name}`);
  assert.deepEqual(published.filter((path) => !used.includes(path)), []);
});

test("the release review is measured on what its coordinator sends and on what its reader accepts", async () => {
  const [{ release_review: review }, coordinator] = await Promise.all([
    readFile("config/performance-budgets.v1.json", "utf8").then(JSON.parse), readFile("automation/astra-release.py", "utf8"),
  ]);
  const list = (source) => [...source.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(review.patterns, list(coordinator.match(/patterns = \[([^\]]+)\]/)[1]));
  assert.deepEqual(review.files, list(coordinator.match(/for p in \[([^\]]+)\]/)[1]));
  assert.ok(coordinator.includes(`'${review.instructions}'`));
  // `codex exec` refuses longer input. The coordinator itself would stop much later.
  assert.ok(review.max_characters <= 1_048_576);
});

test("the release review counts characters, with JSON escapes and the reviewer's instructions", async () => {
  const pages = { "index.html": `<p class="a">\n가</p>`, "data/site.json": `{ "a": 1 }`, "src/a.js": "1\n", "src/deep/b.js": "2\n", "review.md": "심사" };
  await site(pages, async (root) => {
    const files = { "index.html": pages["index.html"], "data/site.json": { a: 1 }, "src/a.js": "1\n" };
    assert.equal(await reviewCharacters(root, { files: ["index.html", "data/site.json"], patterns: ["src/*.js"], instructions: "review.md", log_characters: 7 }), JSON.stringify(files).length + 2 + 7);
  });
});
