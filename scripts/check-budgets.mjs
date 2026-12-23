// Keep sizes inside agreed limits: what a visitor downloads for the first view and after it,
// and what the release reviewer must read. Limits: config/performance-budgets.v1.json.
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const STATIC_IMPORT = /^\s*(?:import|export)\s(?:[^'";]*?\sfrom\s*)?["']([^"']+)["']/gm;
// The same form in a type comment, `typeof import("…")`, loads nothing.
const LATER_IMPORT = /(?<!typeof )\bimport\("([^"]+)"\)/g;

const matches = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);
const beside = (path, reference) => posix.normalize(posix.join(posix.dirname(path), reference));

/** The scripts of a page's first view, and every script that its code can load. */
export async function pageScripts(root, page) {
  const text = path => readFile(join(root, path), 'utf8');
  /** The given modules and every module that they reach through imports of these kinds. */
  const reach = async (modules, ...kinds) => {
    const reached = [...modules];
    for (const module of reached) {
      const source = await text(module);
      for (const reference of kinds.flatMap(kind => matches(source, kind))) {
        const path = beside(module, reference);
        if (!reached.includes(path)) reached.push(path);
      }
    }
    return reached;
  };
  const tags = matches(await text(page), /<script\b[^>]*\bsrc="([^"]+)"/g).map(reference => beside(page, reference));
  const first = await reach(tags, STATIC_IMPORT);
  return { first, every: await reach(first, STATIC_IMPORT, LATER_IMPORT) };
}

/**
 * Bytes of a built page: its first view, and what its own code may load later.
 * Text counts gzipped; fonts and images are already compressed.
 */
export async function pageWeight(root, page, data = [], laterImages = []) {
  const read = path => readFile(join(root, path));
  const text = async path => (await read(path)).toString();
  const total = async (paths, size) => {
    let sum = 0;
    for (const path of new Set(paths)) sum += size(await read(path));
    return sum;
  };
  const gzipped = bytes => gzipSync(bytes).length;
  const raw = bytes => bytes.length;

  const html = await text(page);
  const { first: scripts, every: everyScript } = await pageScripts(root, page);
  const styles = matches(html, /<link rel="stylesheet" href="([^"]+)"/g).map(reference => beside(page, reference));
  const fonts = [];
  for (const style of styles) fonts.push(...matches(await text(style), /url\("([^"]+\.woff2)"\)/g).map(reference => beside(style, reference)));
  const images = matches(html, /<img\b[^>]*\bsrc="([^"]+)"/g).map(reference => beside(page, reference));
  return {
    document: await total([page], gzipped),
    scripts: await total(scripts, gzipped),
    styles: await total(styles, gzipped),
    fonts: await total(fonts, raw),
    images: await total(images, raw),
    data: await total(data, gzipped),
    later_scripts: await total(everyScript.filter(path => !scripts.includes(path)), gzipped),
    later_images: await total(laterImages, raw),
  };
}

/** Characters that automation/astra-release.py sends to the release reviewer, with room for the test log. */
export async function reviewCharacters(root, { files, patterns, instructions, log_characters: log }) {
  const paths = [...files];
  for (const pattern of patterns) {
    const [prefix, suffix] = posix.basename(pattern).split('*');
    const names = (await readdir(join(root, dirname(pattern)))).filter(name => name.startsWith(prefix) && name.endsWith(suffix));
    paths.push(...names.map(name => posix.join(posix.dirname(pattern), name)));
  }
  const evidence = {};
  for (const path of new Set(paths)) {
    const text = await readFile(join(root, path), 'utf8');
    evidence[path] = path.endsWith('.json') ? JSON.parse(text) : text;
  }
  return JSON.stringify(evidence).length + (await readFile(join(root, instructions), 'utf8')).length + log;
}

export function overBudget(weight, limits) {
  return Object.entries(weight).flatMap(([group, size]) => {
    if (!Number.isInteger(limits[group])) throw new Error(`No limit is set for ${group}.`);
    return size > limits[group] ? [`${group}: ${size}, limit ${limits[group]}`] : [];
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const budgets = JSON.parse(await readFile(join(ROOT, 'config/performance-budgets.v1.json'), 'utf8'));
  const failures = [];
  const report = (label, weight, limits) => {
    for (const [group, size] of Object.entries(weight)) console.log(`${label.padEnd(20)} ${group.padEnd(13)} ${String(size).padStart(9)} / ${limits[group]}`);
    failures.push(...overBudget(weight, limits).map(failure => `${label} ${failure}`));
  };
  for (const [page, { data, later_images: laterImages, max_bytes: limits }] of Object.entries(budgets.pages)) {
    report(page, await pageWeight(join(ROOT, 'dist'), page, data, laterImages), limits);
  }
  const { max_characters: characters } = budgets.release_review;
  report('release review', { characters: await reviewCharacters(ROOT, budgets.release_review) }, { characters });
  if (failures.length) {
    console.error(`Over budget:\n${failures.join('\n')}`);
    process.exitCode = 1;
  }
}
