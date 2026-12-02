import { test } from "node:test";
import assert from "node:assert/strict";
import { getFeatured, getProject } from "./content.ts";
import { cardModel, chipText, orderFor, stateLabel } from "./cards.ts";
import type { Project } from "../../content/schema.ts";
import { profile } from "../../content/site.ts";

const project = (slug: string): Project => {
  const p = getProject(slug);
  assert.ok(p, slug);
  return p;
};

test("state labels follow the precedence and never say venture", () => {
  assert.deepEqual(stateLabel(project("kisan-saathi")), {
    text: "Public archive",
    live: false,
  });
  assert.deepEqual(stateLabel(project("bim-automation-suite")), {
    text: "Internal",
    live: false,
  });
  assert.deepEqual(stateLabel(project("knowai")), { text: "Live", live: true });
  assert.deepEqual(stateLabel(project("studio")), { text: "Live", live: true });
  assert.deepEqual(stateLabel(project("d-human")), {
    text: "Side project",
    live: false,
  });
  assert.deepEqual(stateLabel(project("u-cut")), {
    text: "Open source, in progress",
    live: false,
  });
  for (const p of getFeatured())
    assert.doesNotMatch(JSON.stringify(cardModel(p)), /venture/i, p.slug);

  // the rest of the ladder, on synthetic projects
  const base = project("knowai");
  const make = (over: Partial<Project>): Project => ({ ...base, ...over });
  assert.equal(
    stateLabel(make({ framing: "collab", builtFor: "Acme", status: "live" }))
      .text,
    "Built for Acme",
  );
  assert.equal(
    stateLabel(make({ framing: "open-source", status: "live" })).text,
    "Open source",
  );
  assert.equal(
    stateLabel(make({ framing: "creator", status: "pilot" })).text,
    "Pilot",
  );
  assert.equal(
    stateLabel(make({ framing: "creator", status: "in-progress" })).text,
    "In progress",
  );
  assert.equal(
    stateLabel(make({ framing: "creator", status: "archived" })).text,
    "Archived",
  );
  // capability-only outranks everything, archived-with-public-archive outranks plain archived
  assert.equal(
    stateLabel(make({ confidentiality: "capability-only", status: "archived" }))
      .text,
    "Internal",
  );
});

test("chips read value and short label", () => {
  assert.equal(chipText("ks-users"), "800+ users");
  assert.equal(chipText("pin-hours"), "40–50 man-hours/week saved");
  assert.equal(chipText("knowai"), "100K+ views in 5 days");
  const cards = getFeatured().map(cardModel);
  assert.equal(
    cards.find((c) => c.slug === "knowai")?.chip,
    "100K+ views in 5 days",
  );
  assert.equal(cards.find((c) => c.slug === "studio")?.chip, undefined);
  assert.equal(cards.find((c) => c.slug === "knowai")?.quiet, true);
  assert.equal(cards.find((c) => c.slug === "kisan-saathi")?.quiet, undefined);
});

test("private and missing repos get no source link", () => {
  const by = Object.fromEntries(
    getFeatured().map((p) => [p.slug, cardModel(p)]),
  );
  // Kisan Saathi's repo is under his GitHub profile, so it follows the GitHub switch (src/lib/github.ts)
  if (profile.showGithub)
    assert.match(by["kisan-saathi"].source?.href ?? "", /^https:\/\//);
  else assert.equal(by["kisan-saathi"].source, undefined);
  assert.match(by["u-cut"].source?.href ?? "", /^https:\/\//);
  assert.equal(by["bim-automation-suite"].source, undefined); // internal
  assert.equal(by["d-human"].source, undefined); // private
  assert.equal(by["knowai"].source, undefined); // none
  assert.equal(by["studio"].source, undefined); // none
  // visibility decides, not the links: a private repo with a repo link still shows none
  const p = project("u-cut");
  const priv: Project = { ...p, repo: { ...p.repo, visibility: "private" } };
  assert.equal(cardModel(priv).source, undefined);
  const none: Project = { ...p, repo: { ...p.repo, visibility: "none" } };
  assert.equal(cardModel(none).source, undefined);
});

test("a card tolerates empty stacks and says what it is", () => {
  const p = project("d-human");
  assert.equal(p.stack.length, 0);
  const c = cardModel(p);
  assert.equal(c.name, "d-human");
  assert.equal(c.href, "/work/d-human");
  assert.equal(c.icon, "repo");
  assert.match(c.summary, /building on the side/);
  assert.equal(cardModel(project("bim-automation-suite")).icon, "lock");
  assert.equal(cardModel(project("knowai")).icon, "play");
  // summary falls back to the one-liner
  assert.equal(
    cardModel(project("kisan-saathi")).summary,
    project("kisan-saathi").oneLiner,
  );
  assert.ok(cardModel(project("kisan-saathi")).diff?.after.length);
});

test("diff facts never reach the card", () => {
  for (const p of getFeatured()) {
    const c = cardModel(p);
    assert.equal(c.diff && "facts" in c.diff, false, p.slug);
    assert.doesNotMatch(
      [c.summary, ...(c.diff?.before ?? []), ...(c.diff?.after ?? [])].join(
        " ",
      ),
      /95\.4/,
    );
  }
});

test("orderFor puts matches first and keeps their order", () => {
  const cards = getFeatured().map(cardModel);
  const slugs = cards.map((c) => c.slug);
  assert.deepEqual(orderFor("all", cards), slugs);
  assert.deepEqual(orderFor("automate", cards), [
    "bim-automation-suite",
    ...slugs.filter((s) => s !== "bim-automation-suite"),
  ]);
  const create = orderFor("create", cards);
  assert.deepEqual(create.slice(0, 3), ["knowai", "studio", "u-cut"]);
  assert.equal(create.length, slugs.length);
  const build = orderFor("build", cards);
  assert.deepEqual(build.slice(0, 4), [
    "kisan-saathi",
    "bim-automation-suite",
    "d-human",
    "u-cut",
  ]);
});

test("past roles read Past role and the disclaimer rides on the card", () => {
  assert.deepEqual(stateLabel(project("growth-engines")), {
    text: "Past role",
    live: false,
  });
  const groww = project("groww-autotrader");
  assert.ok(groww.disclaimer);
  assert.equal(cardModel(groww).note, groww.disclaimer);
  assert.equal(cardModel(project("knowai")).note, undefined);
  assert.equal(stateLabel(project("kisan-saathi")).text, "Public archive");
  assert.equal(stateLabel(project("bim-automation-suite")).text, "Internal");
  for (const p of getFeatured())
    assert.doesNotMatch(JSON.stringify(cardModel(p)), /venture/i, p.slug);
});
