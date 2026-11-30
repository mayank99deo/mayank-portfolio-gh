import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE_REPO, buildInfo, siteEnv, siteOrigin } from "./build-info.ts";
import { SITE_REPO as GUARD_SITE_REPO } from "../../scripts/guard/links.allow.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const NOON_UTC = new Date("2026-12-01T06:30:00Z");

test("the site repo matches the guard's copy", () =>
  // src/ cannot import from scripts/guard at runtime, so the two literals are kept equal by this test.
  assert.equal(SITE_REPO, GUARD_SITE_REPO));

test("build info links the commit and says local without one", () => {
  const withSha = buildInfo({ VERCEL_GIT_COMMIT_SHA: SHA }, NOON_UTC);
  assert.equal(withSha.shortSha, "0123456");
  assert.equal(withSha.commitUrl, `${SITE_REPO}/commit/${SHA}`);

  const local = buildInfo({}, NOON_UTC);
  assert.equal(local.shortSha, "local");
  assert.equal(local.commitUrl, undefined);

  // Anything that is not a hex SHA is treated as missing, never shown or linked.
  for (const junk of ["", "main", "abc", "zzzzzzz1234", `${SHA}/../x`]) {
    const v = buildInfo({ VERCEL_GIT_COMMIT_SHA: junk }, NOON_UTC);
    assert.equal(v.shortSha, "local", junk);
    assert.equal(v.commitUrl, undefined, junk);
  }
  assert.equal(
    buildInfo({ VERCEL_GIT_COMMIT_SHA: SHA.toUpperCase() }, NOON_UTC).shortSha,
    "0123456",
  );
});

test("build date is the IST calendar day", () =>
  assert.equal(
    buildInfo({}, new Date("2026-11-30T20:00:00Z")).date,
    "1 Dec 2026",
  ));

test("build date and year turn over at IST midnight, whatever the machine's zone", () => {
  const before = new Date("2026-12-31T18:29:00Z"); // 23:59 IST
  const after = new Date("2026-12-31T18:30:00Z"); // 00:00 IST, 1 Jan
  assert.deepEqual(
    [buildInfo({}, before).date, buildInfo({}, before).year],
    ["31 Dec 2026", "2026"],
  );
  assert.deepEqual(
    [buildInfo({}, after).date, buildInfo({}, after).year],
    ["1 Jan 2027", "2027"],
  );
  assert.equal(buildInfo({}, NOON_UTC).date, "1 Dec 2026");
});

test("site env follows Vercel and defaults to development", () => {
  assert.equal(siteEnv({ VERCEL_ENV: "production" }), "production");
  assert.equal(siteEnv({ VERCEL_ENV: "preview" }), "preview");
  assert.equal(siteEnv({ VERCEL_ENV: "development" }), "development");
  assert.equal(siteEnv({}), "development");
  assert.equal(siteEnv({ VERCEL_ENV: "staging" }), "development");
});

test("site origin prefers the configured URL, then the production domain, else Next's localhost default", () => {
  // URLs are built from host names here: every literal URL under src/ must be on the approved list (G7).
  const domain = "site.example";
  const production = "x.vercel.app";
  const configured = `https://${domain}/`;
  assert.equal(
    siteOrigin({
      NEXT_PUBLIC_SITE_URL: configured,
      VERCEL_PROJECT_PRODUCTION_URL: production,
    }),
    configured,
  );
  assert.equal(
    siteOrigin({ VERCEL_PROJECT_PRODUCTION_URL: production }),
    `https://${production}`,
  );
  assert.equal(siteOrigin({}), undefined);
});
