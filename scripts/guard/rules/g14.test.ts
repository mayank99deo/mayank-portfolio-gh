import { test } from "node:test";
import assert from "node:assert/strict";
import {
  approvedPhoneHits,
  identifierKinds,
  redactIdentifiers,
} from "../identifiers.ts";
import { approvedPhones, phoneApproved } from "../identifiers.allow.ts";
import { g14, g14Dist, locationRedactor } from "./g14-identifiers.ts";
import {
  canaryTerms,
  makeBundle,
  makeCtx,
  makeProject,
} from "../fixtures/bundle.ts";
import type { DistContext } from "../types.ts";
import { profile } from "../../../content/site.ts";

// Canary values are assembled at runtime, so this file itself passes the repo-wide identifier scan.
const j = (...parts: string[]) => parts.join("");
const PHONE = j("90000", " ", "00000");
const FULL_WIDTH = (s: string) =>
  s.replace(/\d/g, (d) => String.fromCharCode(0xff10 + Number(d)));

test("phone numbers: spaced, hyphenated, bare, prefixed and full-width", () => {
  for (const s of [
    PHONE,
    j("90000", "-", "00000"),
    j("90000", "00000"),
    j("+91", "-", "90000", "-", "00000"),
    j("+91 ", "90000", " ", "00000"),
    j("91", "90000", "00000"),
    j("0", "90000", "00000"),
    j("900 ", "000 ", "0000"),
    j("call ", "60000", "00000", "."),
    FULL_WIDTH(PHONE),
  ])
    assert.deepEqual(identifierKinds(`We shipped ${s} today`), ["phone"], s);
});

test("phone pattern leaves versions, dates, long numbers and spaced digits alone", () => {
  for (const s of [
    "Revit 2026",
    "Nova-2",
    "16.4.6",
    "2026-07-01",
    "25–55 s",
    j("90000", "0000"), // nine digits
    j("8", "90000", "00000"), // eleven digits, no prefix
    j("50000", " ", "00000"), // starts with 5
    j("1700000000", "000"), // a timestamp
    j("90000", "00000", ".5"), // a decimal
    j("0x", "90000", "00000"), // hex
    "M6 7 8 9 1 2 3 4 5 6", // svg-like single digits
  ])
    assert.deepEqual(identifierKinds(s), [], s);
});

test("PIN codes count only near a place word", () => {
  const pin = j("123", "456");
  const spaced = j("123", " ", "456");
  assert.deepEqual(identifierKinds(j("Jharkhand ", pin)), ["pin"]);
  assert.deepEqual(identifierKinds(j("Deoghar, ", spaced)), ["pin"]);
  assert.deepEqual(identifierKinds(j("PIN: ", pin)), ["pin"]);
  assert.deepEqual(identifierKinds(j(pin, ", India")), ["pin"]);
  assert.deepEqual(identifierKinds(FULL_WIDTH(j("Jharkhand ", pin))), ["pin"]);
  assert.deepEqual(identifierKinds(`We shipped ${pin} today`), []);
  const far = j("Jharkhand", " ".repeat(5), "x".repeat(45), " ", pin);
  assert.deepEqual(identifierKinds(far), []);
  assert.deepEqual(identifierKinds(j("Jharkhand ", pin, "7")), []);
});

test("JSON numbers such as the budget baseline do not count", () => {
  const budget = JSON.stringify({ baselineGzBytes: 134997, ownGzBytes: 12288 });
  assert.deepEqual(identifierKinds(budget), []);
});

test("roll-number and staff-ID shapes", () => {
  assert.deepEqual(identifierKinds(j("ABC", "/", "00000", "/", "00")), [
    "roll",
  ]);
  for (const s of [
    j("Emp ID: ", "4521"),
    j("employee no. ", "4521"),
    j("Staff code ", "778"),
    j("emp#", "1234"),
    j("employee number ", "E", "4521"),
  ])
    assert.deepEqual(identifierKinds(s), ["staff-id"], s);
  for (const s of [
    "src/app/page.tsx",
    j("2026", "/", "11", "/", "28"),
    "a/1/2",
    "a staff of three",
    "temp id 4",
  ])
    assert.deepEqual(identifierKinds(s), [], s);
});

test("email addresses other than the allowlisted ones", () => {
  assert.deepEqual(identifierKinds(j("zorblax", "@", "example.test")), [
    "email",
  ]);
  for (const lookalike of [
    j("vrintok", "@", "users.noreply.github.com.x.test"),
    j("mayank29deo", "@", "gmail.com.x.test"),
    j("x.mayank29deo", "@", "gmail.com"),
  ])
    assert.deepEqual(identifierKinds(lookalike), ["email"], lookalike);
  for (const ok of [
    "mailto:mayank29deo@gmail.com",
    "MAYANK29DEO@GMAIL.COM",
    "309304990+mayank99deo@users.noreply.github.com",
    "Co-Authored-By: Claude <noreply@anthropic.com>",
    "pnpm@12.21.0+sha512.66fd",
    "@types/node",
  ])
    assert.deepEqual(identifierKinds(ok), [], ok);
});

test("redactIdentifiers removes every digit and the address", () => {
  const text = j("ring ", PHONE, " or ", "skreeb", "@", "example.test");
  const out = redactIdentifiers(text);
  assert.ok(!/\d/.test(out));
  assert.ok(!out.includes("skreeb"));
  assert.equal(redactIdentifiers("plain"), "plain");
});

test("g14 flags content and MDX, and reports the kind only", () => {
  const base = makeBundle();
  const ctx = makeCtx({
    content: {
      ...base,
      profile: { ...base.profile, bio: `We shipped ${PHONE} today.` },
      projects: [makeProject({ oneLiner: j("Jharkhand ", "123", "456") })],
    },
    mdx: { x: j("Roll ", "ABC", "/", "00000", "/", "00") },
  });
  const v = g14(ctx);
  assert.deepEqual(
    v.map((x) => [x.rule, x.file, x.path, x.detail]),
    [
      ["G14", "content/site.ts", "profile.bio", "phone number"],
      [
        "G14",
        "content/projects.ts",
        "projects[0].oneLiner",
        "PIN code near a place name",
      ],
      ["G14", "content/case-studies/x.mdx", "mdx", "roll-number shape"],
    ],
  );
  assert.ok(!/\d{5}/.test(JSON.stringify(v)));
});

test("g14 passes clean content", () => {
  assert.deepEqual(g14(makeCtx()), []);
});

test("g14 dist flags an identifier in built text and masks the path", () => {
  const ctx: DistContext = {
    pages: [],
    texts: [
      { path: ".next/static/chunks/a.js", text: `x="${PHONE}"` },
      { path: ".next/static/chunks/b.js", text: "var n=134997,m=12288;" },
    ],
    homeScriptsGzBytes: 0,
    budget: { baselineGzBytes: 1, ownGzBytes: 1 },
    terms: canaryTerms,
    env: "production",
  };
  const v = g14Dist(ctx);
  assert.equal(v.length, 1);
  assert.equal(v[0].file, ".next/static/chunks/a.js");
  const redact = locationRedactor(canaryTerms);
  assert.ok(!/\d/.test(redact(`docs/${PHONE}.md`)));
  assert.ok(!redact("docs/zorblax.md").includes("zorblax"));
});

// Mayank published his own number with consent (2026-11-30); it is the only phone number allowed.
const OWN = approvedPhones[0];
const own = (sep: string) => [OWN.slice(0, 5), OWN.slice(5)].join(sep);

test("the approved number passes in any format, and only that number", () => {
  assert.deepEqual(approvedPhones, ["7004369269"]);
  for (const s of [
    j("+91 ", own(" ")),
    j("+91", OWN),
    j("0", OWN),
    j("91", own("-")),
    j("+91-", own("-")),
    own(" "),
    j("tel:+91", OWN),
    FULL_WIDTH(j("+91 ", own(" "))),
  ])
    assert.deepEqual(identifierKinds(`Call ${s} any time`), [], s);
  assert.equal(redactIdentifiers(j("+91 ", own(" "))), j("+91 ", own(" ")));
});

test("every other mobile number still fails, including one digit away from the approved one", () => {
  assert.deepEqual(identifierKinds(`Call ${PHONE}`), ["phone"]);
  for (let i = 0; i < OWN.length; i++) {
    const d = (Number(OWN[i]) + 1) % 10;
    const near = OWN.slice(0, i) + d + OWN.slice(i + 1);
    assert.ok(!phoneApproved(near), near);
    // A changed first digit below 6 is no longer a mobile shape at all; every other change must be caught.
    if (/^[6-9]/.test(near))
      assert.deepEqual(identifierKinds(j("+91 ", near)), ["phone"], near);
  }
  assert.deepEqual(identifierKinds(j("+91 ", own(" "), " or ", PHONE)), [
    "phone",
  ]);
});

test("PIN codes, roll numbers, staff IDs and other emails still fail next to the approved number", () => {
  const near = j("+91 ", own(" "), ", ");
  assert.deepEqual(identifierKinds(j(near, "Jharkhand ", "123", "456")), [
    "pin",
  ]);
  assert.deepEqual(
    identifierKinds(j(near, "Roll ", "ABC", "/", "00000", "/", "00")),
    ["roll"],
  );
  assert.deepEqual(identifierKinds(j(near, "staff id ", "40404")), [
    "staff-id",
  ]);
  assert.deepEqual(identifierKinds(j(near, "nobody", "@", "example.test")), [
    "email",
  ]);
});

test("g14 passes the approved number in the profile and flags any other", () => {
  const base = makeBundle();
  assert.deepEqual(g14(makeCtx()), []);
  const other = makeCtx({
    content: {
      ...base,
      profile: {
        ...base.profile,
        phone: { display: PHONE, tel: `tel:+91${PHONE.replace(/ /g, "")}` },
      },
    },
  });
  assert.deepEqual(
    g14(other).map((v) => [v.path, v.detail]),
    [
      ["profile.phone.display", "phone number"],
      ["profile.phone.tel", "phone number"],
    ],
  );
});

test("g14 dist allows the approved phone only on contact and resume", () => {
  const forms = [own(" "), own(""), j("+91 ", own(" ")), j("tel:+91", own(""))];
  const run = (path: string, text: string) =>
    g14Dist({
      pages: [],
      texts: [{ path, text }],
      homeScriptsGzBytes: 0,
      budget: { baselineGzBytes: 1, ownGzBytes: 1 },
      terms: canaryTerms,
      env: "production",
    });
  for (const f of forms) {
    for (const ok of [
      ".next/server/app/contact.html",
      ".next/server/app/contact.rsc",
      ".next/server/app/contact/page.rsc",
      ".next/server/app/resume.html",
      ".next/server/app/resume.rsc",
    ])
      assert.deepEqual(run(ok, `x ${f} y`), [], `${ok} ${f}`);
    for (const bad of [
      ".next/server/app/index.html",
      ".next/server/app/index.rsc",
      ".next/server/app/contacts.html",
      ".next/server/app/contact-us.html",
      ".next/static/chunks/a.js",
      ".next/server/app/palette.json.body",
    ]) {
      const v = run(bad, `x ${f} y`);
      assert.equal(v.length, 1, `${bad} ${f}`);
      assert.equal(v[0].detail, "approved phone outside /contact and /resume");
      assert.ok(!JSON.stringify(v).includes(OWN));
    }
  }
  assert.deepEqual(run(".next/server/app/index.html", "no number here"), []);
});

test("approvedPhoneHits counts the approved number in any formatting", () => {
  assert.equal(approvedPhoneHits(own(" ")), 1);
  assert.equal(approvedPhoneHits(j("tel:+91", own(""))), 1);
  assert.equal(approvedPhoneHits(j("+91-", own("-"))), 1);
  assert.equal(approvedPhoneHits(PHONE), 0);
  assert.equal(approvedPhoneHits("nothing"), 0);
});

test("g14 dist allows the approved phone only in contact and resume outputs, local and Vercel", () => {
  // The published number as the site renders it, from content/site.ts.
  const forms = [profile.phone.display, profile.phone.tel];
  const run = (path: string, text: string) =>
    g14Dist({
      pages: [],
      texts: [{ path, text }],
      homeScriptsGzBytes: 0,
      budget: { baselineGzBytes: 1, ownGzBytes: 1 },
      terms: canaryTerms,
      env: "production",
    });
  for (const f of forms) {
    for (const ok of [
      ".next/server/app/contact.html",
      ".next/server/app/resume.rsc",
      ".next/output/functions/contact.prerender-fallback.html",
      ".next/output/functions/contact.prerender-fallback.rsc",
      ".next/output/functions/resume.prerender-fallback.html",
      ".next/output/functions/resume.prerender-fallback.rsc",
    ])
      assert.deepEqual(run(ok, `x ${f} y`), [], `${ok} ${f}`);
    for (const bad of [
      ".next/output/functions/work.prerender-fallback.html",
      ".next/output/functions/index.prerender-fallback.html",
      ".next/output/functions/contactx.prerender-fallback.html",
      ".next/output/functions/resumes.prerender-fallback.rsc",
      ".next/output/static/404.html",
      ".next/output/contact.prerender-fallback.html",
      "x/.next/output/functions/contact.prerender-fallback.html",
      ".next/static/chunks/x.js",
    ]) {
      const v = run(bad, `x ${f} y`);
      assert.equal(v.length, 1, `${bad} ${f}`);
      assert.equal(v[0].detail, "approved phone outside /contact and /resume");
      assert.ok(!JSON.stringify(v).includes(OWN));
    }
  }
});
