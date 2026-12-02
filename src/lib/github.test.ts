import { test } from "node:test";
import assert from "node:assert/strict";
import { isGithubOf, shownLinks } from "./github.ts";
import { cardModel } from "./cards.ts";
import { getProjects } from "./content.ts";
import { repoPage, repoSlugs } from "./repo.ts";
import { resumeModel, resumeText } from "./resume.ts";
import { workList } from "./work.ts";
import { profile } from "../../content/site.ts";

const handle = profile.githubPrimary;
const hisGithub = new RegExp(
  String.raw`github\.com\\?/${handle}(?![\w-])`,
  "i",
);

// Literal URLs here are approved ones (src/ is scanned as page code); the variants are derived from them.
const PROFILE = "https://github.com/mayank29deo";
const REPO = "https://github.com/mayank29deo/KisanSaathi";
const OTHER = "https://github.com/U-Cut/u-cut"; // another account
const SITE = "https://d-human.fit"; // not GitHub

test("isGithubOf matches a profile and its repos, and nothing else", () => {
  for (const ok of [
    PROFILE,
    `${PROFILE}/`,
    REPO,
    `${REPO}?tab=readme#top`,
    PROFILE.replace("://", "://www.").toUpperCase(),
    PROFILE.replace("https:", "http:"),
  ])
    assert.ok(isGithubOf(ok, handle), ok);
  for (const no of [
    `${PROFILE}x`,
    OTHER,
    `${SITE}/github.com/${handle}`,
    PROFILE.replace("github.com", "gist.github.com"),
    `mailto:${handle}@example.org`,
    "/work/kisan-saathi",
  ])
    assert.equal(isGithubOf(no, handle), false, no);
});

test("shownLinks keeps everything with the switch on, and drops only that profile's links with it off", () => {
  const links = [PROFILE, REPO, OTHER, SITE].map((href) => ({ href }));
  assert.deepEqual(shownLinks(links, true, handle), links);
  assert.deepEqual(shownLinks(links, false, handle), links.slice(2));
});

test("with the switch as committed, nothing the pages render links to his GitHub while it is off", () => {
  const rendered = JSON.stringify({
    sidebar: shownLinks(profile.socials),
    cards: getProjects().map(cardModel),
    work: workList(),
    // what a repo page renders: everything but the raw project (its links are never rendered as they are), and each
    // folder's links as the folders component shows them
    repos: repoSlugs().map((s) => {
      const page = repoPage(s)!;
      return {
        ...page,
        project: undefined,
        folders: page.folders.map((f) => shownLinks(f.links)),
      };
    }),
    resume: resumeModel(),
    resumeText: resumeText(resumeModel()),
  });
  if (profile.showGithub) {
    assert.match(rendered, hisGithub);
    return;
  }
  assert.doesNotMatch(rendered, hisGithub);
  // the links are still in content, and other GitHub accounts still render
  assert.ok(profile.socials.some((s) => isGithubOf(s.href, handle)));
  assert.match(rendered, /github\.com\/U-Cut\/u-cut/);
});
