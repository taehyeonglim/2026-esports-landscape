import assert from "node:assert/strict";
import test from "node:test";

import config from "../playwright.config.mjs";
import { checkoutPort } from "../scripts/checkout-port.mjs";

test("browser tests only ever read the build of their own checkout", () => {
  const { port } = new URL(config.use.baseURL);
  assert.equal(Number(port), checkoutPort(new URL("..", import.meta.url)));
  assert.equal(new URL(config.webServer.url).port, port);
  assert.ok(config.webServer.command.includes(` ${port} `));
  assert.equal(config.webServer.reuseExistingServer, false, "a server left on the port may be serving another checkout");
});

test("two checkouts on one machine get different, stable and unprivileged ports", () => {
  const [release, worktree] = ["file:///srv/release/", "file:///srv/worktree/"].map((path) => checkoutPort(new URL(path)));
  assert.notEqual(release, worktree);
  assert.equal(release, checkoutPort(new URL("file:///srv/release/")));
  for (const port of [release, worktree]) assert.ok(port >= 20_000 && port < 30_000);
});
