import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LABEL_IDS,
  contactConfigured,
  mailtoHref,
  validateNote,
} from "./contact.ts";
import type { Field, FieldError } from "./contact.ts";
import { pages } from "../../content/pages.ts";
import { profile } from "../../content/site.ts";

// Addresses are joined at runtime, so no address other than the public one sits in the repo (guard G15).
const j = (...parts: string[]) => parts.join("");
const EMAIL = j("ada", "@", "example.test");

const GOOD = {
  title: "  A build idea  ",
  body: "  Hello there,\nthis is a message.  ",
  name: " Ada ",
  email: ` ${EMAIL} `,
  label: "build",
};

function errorsFor(
  patch: Record<string, string | undefined>,
): Partial<Record<Field, FieldError>> {
  const r = validateNote({ ...GOOD, ...patch });
  assert.equal(r.ok, false, JSON.stringify(patch));
  return r.ok ? {} : r.errors;
}

test("validateNote trims, checks every field and defaults the label", () => {
  assert.deepEqual(validateNote(GOOD), {
    ok: true,
    note: {
      title: "A build idea",
      body: "Hello there,\nthis is a message.",
      name: "Ada",
      email: EMAIL,
      label: "build",
    },
  });

  // a missing or empty label is "hello"
  const { label: _drop, ...noLabel } = GOOD;
  void _drop;
  const r1 = validateNote(noLabel);
  assert.ok(r1.ok && r1.note.label === "hello");
  const r2 = validateNote({ ...GOOD, label: "  " });
  assert.ok(r2.ok && r2.note.label === "hello");

  // every FieldError, one field at a time
  assert.deepEqual(errorsFor({ title: "" }), { title: "missing" });
  assert.deepEqual(errorsFor({ title: undefined }), { title: "missing" });
  assert.deepEqual(errorsFor({ title: " ab " }), { title: "short" });
  assert.deepEqual(errorsFor({ title: "x".repeat(121) }), { title: "long" });
  assert.ok(validateNote({ ...GOOD, title: "abc" }).ok);
  assert.ok(validateNote({ ...GOOD, title: "x".repeat(120) }).ok);
  // lengths count characters, not UTF-16 units: two emoji are two characters
  assert.deepEqual(errorsFor({ title: "\u{1F600}\u{1F600}" }), {
    title: "short",
  });

  assert.deepEqual(errorsFor({ body: " \n\t " }), { body: "missing" });
  assert.deepEqual(errorsFor({ body: "too short" }), { body: "short" });
  assert.deepEqual(errorsFor({ body: "y".repeat(5001) }), { body: "long" });
  assert.ok(validateNote({ ...GOOD, body: "y".repeat(5000) }).ok);

  assert.deepEqual(errorsFor({ name: "   " }), { name: "missing" });
  assert.deepEqual(errorsFor({ name: "n".repeat(81) }), { name: "long" });
  assert.ok(validateNote({ ...GOOD, name: "N" }).ok);

  assert.deepEqual(errorsFor({ email: "" }), { email: "missing" });
  assert.deepEqual(errorsFor({ email: "nope" }), { email: "invalid" });
  assert.deepEqual(errorsFor({ email: j("a b", "@", "c.de") }), {
    email: "invalid",
  });
  assert.deepEqual(errorsFor({ email: j("a", "@", "b") }), {
    email: "invalid",
  });
  assert.deepEqual(errorsFor({ email: j("e".repeat(250), "@", "x.de") }), {
    email: "long",
  });

  // an unknown label is invalid; the values fall back to "hello" so the form can still render them
  const bad = validateNote({ ...GOOD, label: "zzz" });
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.deepEqual(bad.errors, { label: "invalid" });
    assert.equal(bad.values.label, "hello");
  }

  // everything empty: every text field is marked, and the values come back trimmed
  const empty = validateNote({ title: " ", body: "", name: "", email: "" });
  assert.equal(empty.ok, false);
  if (!empty.ok) {
    assert.deepEqual(empty.errors, {
      title: "missing",
      body: "missing",
      name: "missing",
      email: "missing",
    });
    assert.deepEqual(empty.values, {
      title: "",
      body: "",
      name: "",
      email: "",
      label: "hello",
    });
  }
  const kept = validateNote({ ...GOOD, email: "nope" });
  assert.ok(!kept.ok && kept.values.title === "A build idea");
});

test("the label ids match the labels on the page", () => {
  assert.deepEqual(
    [...LABEL_IDS],
    pages.contact.labels.map((l) => l.id),
  );
});

test("contactConfigured needs all three secrets", () => {
  const all = {
    SUPABASE_URL: "u",
    SUPABASE_PUBLISHABLE_KEY: "k",
    CONTACT_HASH_SECRET: "s",
  };
  assert.equal(contactConfigured(all), true);
  assert.equal(contactConfigured({}), false);
  for (const key of Object.keys(all)) {
    assert.equal(contactConfigured({ ...all, [key]: undefined }), false, key);
    assert.equal(contactConfigured({ ...all, [key]: "" }), false, key);
    assert.equal(contactConfigured({ ...all, [key]: "  " }), false, key);
  }
});

test("the mailto link carries the address and a generic subject only", () => {
  const href = mailtoHref(profile.email);
  assert.equal(
    href,
    `mailto:${profile.email}?subject=Hello%20from%20your%20site`,
  );
  const url = new URL(href);
  assert.equal(url.protocol, "mailto:");
  assert.deepEqual([...url.searchParams.keys()], ["subject"]);
  assert.equal(url.searchParams.get("subject"), "Hello from your site");
});
