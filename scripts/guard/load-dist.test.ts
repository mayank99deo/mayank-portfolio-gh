import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { GuardConfigError } from "./env.ts";
import {
  prerenderedFiles,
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

test("dist reads Vercel's adapter output when .next/server/app has no pages", async () => {
  const root = mkdtempSync(join(tmpdir(), "guard-adapter-"));
  try {
    const fn = join(root, ".next", "output", "functions");
    const st = join(root, ".next", "output", "static");
    mkdirSync(join(fn, "index.segments"), { recursive: true });
    mkdirSync(join(st, "_next", "static", "chunks"), { recursive: true });
    mkdirSync(join(root, "scripts", "guard"), { recursive: true });
    writeFileSync(
      join(root, "scripts", "guard", "budget.json"),
      '{"baselineGzBytes":1,"ownGzBytes":1}',
    );
    writeFileSync(
      join(fn, "index.prerender-fallback.html"),
      '<html><script src="/_next/static/chunks/a.js"></script></html>',
    );
    writeFileSync(join(fn, "index.rsc.prerender-fallback.rsc"), "rsc");
    writeFileSync(
      join(fn, "index.segments", "_full.segment.rsc.prerender-fallback.rsc"),
      "seg",
    );
    writeFileSync(join(fn, "index.prerender-config.json"), "{}");
    writeFileSync(join(st, "404.html"), "<html>404</html>");
    writeFileSync(
      join(st, "_next", "static", "chunks", "a.js"),
      "x;".repeat(40),
    );
    assert.equal(prerenderedFiles(join(root, "nothing-here")), undefined);
    const ctx = await loadDistContext(root, { terms: canaryTerms, env: {} });
    assert.deepEqual(ctx.pages.map((p) => p.route).sort(), [
      "/",
      "/_not-found",
    ]);
    const paths = ctx.texts.map((t) => t.path);
    assert.ok(
      paths.includes(".next/output/functions/index.rsc.prerender-fallback.rsc"),
    );
    assert.ok(
      paths.includes(
        ".next/output/functions/index.segments/_full.segment.rsc.prerender-fallback.rsc",
      ),
    );
    assert.ok(!paths.some((p) => p.endsWith("prerender-config.json")));
    assert.ok(ctx.homeScriptsGzBytes > 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
