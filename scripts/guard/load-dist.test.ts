import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { GuardConfigError } from "./env.ts";
import {
  findAppDir,
  homeScriptsGz,
  loadDistContext,
  scriptSrcs,
} from "./load-dist.ts";
import { canaryTerms } from "./fixtures/bundle.ts";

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

test("dist reads route-handler bodies and CSS", async () => {
  const root = mkdtempSync(join(tmpdir(), "guard-"));
  const app = join(root, ".next", "server", "app");
  mkdirSync(app, { recursive: true });
  mkdirSync(join(root, ".next", "static", "css"), { recursive: true });
  mkdirSync(join(root, "scripts", "guard"), { recursive: true });
  writeFileSync(
    join(root, "scripts", "guard", "budget.json"),
    '{"baselineGzBytes":1,"ownGzBytes":1}',
  );
  writeFileSync(join(app, "index.html"), "<html></html>");
  writeFileSync(join(app, "palette.json.body"), "[1]");
  writeFileSync(join(root, ".next", "static", "css", "a.css"), "a{}");
  const ctx = await loadDistContext(root, { terms: canaryTerms, env: {} });
  const paths = ctx.texts.map((t) => t.path);
  assert.ok(paths.includes(".next/server/app/palette.json.body"));
  assert.ok(paths.includes(".next/static/css/a.css"));
  assert.deepEqual(
    ctx.pages.map((p) => p.route),
    ["/"],
  );
});

test("findAppDir prefers .next/server/app and falls back to Vercel's adapter output", () => {
  const root = mkdtempSync(join(tmpdir(), "guard-appdir-"));
  try {
    assert.equal(findAppDir(root), undefined);
    mkdirSync(join(root, ".next", "output", "static"), { recursive: true });
    writeFileSync(
      join(root, ".next", "output", "static", "index.html"),
      "<p>home</p>",
    );
    assert.equal(
      findAppDir(root)?.replace(/\/$/, ""),
      join(".next", "output", "static"),
    );
    mkdirSync(join(root, ".next", "server", "app"), { recursive: true });
    writeFileSync(
      join(root, ".next", "server", "app", "index.html"),
      "<p>home</p>",
    );
    assert.equal(findAppDir(root), join(".next", "server", "app"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
