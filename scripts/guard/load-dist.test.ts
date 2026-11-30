import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { GuardConfigError } from "./env.ts";
import { homeScriptsGz, scriptSrcs } from "./load-dist.ts";

test("scriptSrcs skips nomodule scripts", () => {
  const html =
    '<script src="/_next/static/a.js"></script><script src="/_next/static/poly.js" nomodule=""></script><script nomodule src="/_next/static/p2.js"></script>';
  assert.deepEqual(scriptSrcs(html), ["/_next/static/a.js"]);
});

test("scriptSrcs drops query strings and counts a src once", () => {
  const html =
    '<script src="/_next/static/a.js?v=1"></script><script src="/_next/static/a.js"></script>';
  assert.deepEqual(scriptSrcs(html), ["/_next/static/a.js"]);
});

test("scriptSrcs ignores preload links and keeps async and defer scripts", () => {
  const html =
    '<link rel="preload" as="script" href="/_next/static/pre.js"/><script src="/_next/static/b.js" async=""></script><script defer src="/_next/static/c.js"></script>';
  assert.deepEqual(scriptSrcs(html), [
    "/_next/static/b.js",
    "/_next/static/c.js",
  ]);
});

test("homeScriptsGz sums gzip bytes and reports a missing chunk", async () => {
  const root = mkdtempSync(join(tmpdir(), "guard-"));
  mkdirSync(join(root, ".next", "static"), { recursive: true });
  const body = "console.log(1);".repeat(50);
  writeFileSync(join(root, ".next", "static", "a.js"), body);
  const html = '<script src="/_next/static/a.js"></script>';
  assert.equal(await homeScriptsGz(root, html), gzipSync(body).length);
  await assert.rejects(
    homeScriptsGz(root, '<script src="/_next/static/gone.js"></script>'),
    GuardConfigError,
  );
});
