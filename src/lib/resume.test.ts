import { test } from "node:test";
import assert from "node:assert/strict";
import { fileSize, resumeModel, resumeText } from "./resume.ts";
import { facts } from "../../content/facts.ts";
import { profile } from "../../content/site.ts";
import { getFeatured } from "./content.ts";

test("the resume carries the approved contact lines and the latest titles", () => {
  const m = resumeModel();
  const t = resumeText(m);
  assert.ok(t.startsWith("# Mayank Narayan\n"), t.slice(0, 40));
  for (const s of [
    profile.phone.display,
    profile.email,
    "Executive Engineer, Product & R&D (BIM)",
    "CGPA 7.12",
    "Bangalore, India",
  ])
    assert.ok(t.includes(s), s);
  assert.equal(m.header.phone.tel, profile.phone.tel);
  assert.doesNotMatch(t, /TODO/);

  // one programme only, and no wording that would point at a second one
  assert.equal(m.education.length, 1);
  assert.match(m.education[0].programme, /^B\.Tech/);
  assert.doesNotMatch(t, /post-?graduate|diploma|\bMBA\b|management/i);

  // "%" only inside fact values: no school percentages
  let rest = t;
  for (const f of Object.values(facts))
    if (f.value.includes("%")) rest = rest.split(f.value).join("");
  assert.doesNotMatch(rest, /%/);

  // Kisan Saathi is a project with no title: never an experience entry, and its work item has no role
  assert.ok(
    !m.experience.some((e) => /Kisan Saathi/.test(`${e.org} ${e.role}`)),
  );
  const ks = m.work.find((w) => w.slug === "kisan-saathi");
  assert.ok(ks);
  assert.deepEqual(Object.keys(ks).sort(), [
    "chip",
    "href",
    "slug",
    "summary",
    "title",
  ]);
  const ksLines = t.split("\n").filter((l) => l.includes("Kisan Saathi"));
  assert.ok(
    ksLines.some((l) => l.startsWith(`- **Kisan Saathi** (${ks.chip}): `)),
  );
  assert.ok(
    ksLines.every((l) => l.startsWith("- ")),
    ksLines.join("\n"),
  );
});

test("experience runs newest first with en-dash periods", () => {
  const m = resumeModel();
  const first = m.experience[0];
  assert.equal(first.org, "Pinnacle Infotech");
  assert.equal(first.role, "Executive Engineer, Product & R&D (BIM)");
  assert.equal(first.periodLabel, "Jul 2026 – present");
  assert.equal(m.experience.at(-1)?.org, "Biryani In Cage, Deoghar");
  assert.equal(m.experience.at(-1)?.periodLabel, "Aug 2022 – Mar 2025");
  assert.equal(
    m.experience.find((e) => e.org === "Riverline")?.periodLabel,
    "Jan 2026",
  );
  for (const e of m.experience) assert.doesNotMatch(e.periodLabel, /-/);
  // outcome facts read "value label"
  const pin = facts["pin-hours"];
  assert.deepEqual(first.outcomes, [`${pin.value} ${pin.label}`]);
  const t = resumeText(m);
  const order = m.experience.map((e) => t.indexOf(`### ${e.role} · ${e.org}`));
  assert.ok(order.every((i) => i > 0));
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
});

test("selected work is the six featured projects with their chips", () => {
  const m = resumeModel();
  const featured = getFeatured();
  assert.equal(m.work.length, 6);
  assert.deepEqual(
    m.work.map((w) => w.slug),
    featured.map((p) => p.slug),
  );
  const ks = m.work.find((w) => w.slug === "kisan-saathi");
  assert.equal(
    ks?.chip,
    `${facts["ks-users"].value} ${facts["ks-users"].label}`,
  );
  for (const w of m.work) assert.equal(w.href, `/work/${w.slug}`);
});

test("plain text has every section, skills and achievement values", () => {
  const m = resumeModel();
  const t = resumeText(m);
  for (const h of [
    "## Experience",
    "## Selected work",
    "## Education",
    "## Skills",
    "## Achievements",
  ])
    assert.ok(t.includes(`\n${h}\n`), h);
  assert.ok(t.includes("- Languages: Python, C, C++, JavaScript, SQL, HTML"));
  assert.ok(
    m.achievements.includes(`Coding problems solved · ${facts.code.value}`),
  );
  // a title that already carries its value is not repeated
  assert.ok(m.achievements.includes("Highest scorer, 8th semester"));
  assert.ok(t.endsWith("\n"));
  assert.doesNotMatch(t, /\n\n\n/);
});

test("file sizes read as KB or MB", () => {
  assert.equal(fileSize(254924), "255 KB");
  assert.equal(fileSize(400), "1 KB");
  assert.equal(fileSize(999_400), "999 KB");
  assert.equal(fileSize(1_000_000), "1 MB");
  assert.equal(fileSize(1_250_000), "1.3 MB");
});

test("the resume PDF is an exact Blob URL with a filename and a size", () => {
  const pdf = profile.resumePdf;
  assert.ok(pdf);
  assert.match(
    pdf.href,
    /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/media\/[\w-]+\.pdf\?download=1$/,
  );
  assert.ok(pdf.href.includes(`/media/${pdf.filename}?`));
  assert.ok(pdf.bytes > 0 && pdf.bytes < 500_000, "kept small");
});
