import { facts } from "../../../content/facts.ts";
import { publicEverywhere, buzzwords } from "../terms.public.ts";
import type { ContentBundle, SourceContext, Terms } from "../types.ts";
import type { Copy, Experience, Pages, Profile, Project, SkillGroup } from "../../../content/schema.ts";

// Canary terms only. The real private lists never appear in tracked files.
export const canaryTerms: Terms = {
  publicEverywhere,
  buzzwords,
  scoped: ["zor-blax", "plum quat"],
  everywhere: ["vrintok"],
  employer: ["skreeb"],
  scopedCodeAllow: ["zor-blax-side", "use plum quat"],
};

export function makeProject(over: Partial<Project> = {}): Project {
  return {
    slug: "demo",
    title: "Demo",
    oneLiner: "A plain sentence.",
    tracks: ["build"],
    framing: "side-project",
    confidentiality: "public",
    status: "live",
    built: [],
    stack: [],
    outcomes: [],
    links: [],
    media: [],
    featured: false,
    order: 1,
    repo: { name: "demo", visibility: "public", topics: [] },
    ...over,
  };
}

export function makeExperience(over: Partial<Experience> = {}): Experience {
  return {
    id: "org",
    tracks: ["build"],
    feed: { start: "A plain line." },
    org: "Org",
    role: "Role",
    framing: "past-role",
    confidentiality: "public",
    dates: { start: "2024", end: "2025-03" },
    bullets: ["A plain bullet."],
    ...over,
  };
}

const neutralProfile: Profile = {
  name: "Demo Person",
  slug: "demo",
  headline: "A plain headline",
  bio: "A plain bio.",
  tagline: "A plain tagline",
  location: "Bangalore, India",
  hometown: "Deoghar, Jharkhand",
  email: "demo@users.noreply.github.com",
  // The one approved number (identifiers.allow.ts); any other number would fail G14.
  phone: { display: "+91 70043 69269", tel: "tel:+917004369269" },
  status: { label: "A plain label", org: "A plain org" },
  avatar: {
    src: "/avatar.webp",
    small: "/avatar-s.webp",
    face: "/face.webp",
    alt: "A plain avatar",
  },
  socials: [],
  githubPrimary: "demo",
  showGithub: true,
};

const neutralCopy: Copy = {
  heroA: { title: "A title", body: "A plain body." },
  heroB: {
    title: "A plain title",
    strike: "plain",
    highlight: "title",
    body: "A plain body.",
    from: "A plain line.",
    quips: ["A plain quip."],
  },
  heroC: { labels: ["Alpha", "Beta"] },
  start: { label: "a plain label", links: [] },
  meetReel: {
    src: "https://example.org/a.mp4",
    poster: "/a.webp",
    width: 9,
    height: 16,
    durationS: 10,
    title: "A title",
    caption: "A plain caption.",
    covers: ["A plain line"],
    note: "A plain note.",
    description: "A plain description.",
  },
  banner: { lead: "A plain lead.", body: "A plain body.", yes: "Yes", no: "No" },
  numbers: [],
  reels: [],
  upline: [],
  composer: { title: "A title", body: "A plain body.", placeholder: "Hi,", button: "Next" },
  ticket: { next: "Up next" },
  signoff: { word: "Word" },
};

const neutralPages: Pages = {
  work: { lead: "A plain lead." },
  repo: { archived: "A plain line.", internal: "A plain line." },
  creator: {
    wallEmpty: "A plain line.",
    collabs: "A plain line.",
    tape: "A plain line.",
    film: { title: "A title", logline: "A plain logline." },
  },
  about: {
    title: "A title",
    lead: "A plain lead.",
    chapters: [{ id: "c", title: "A title", body: ["A plain paragraph."] }],
    beyond: [{ title: "A title", body: "A plain body." }],
    wallLead: "A plain line.",
  },
  now: { lead: "A plain lead." },
  contact: {
    title: "A title",
    lead: "A plain lead.",
    labels: [{ id: "hello", name: "A name", description: "A plain description." }],
    sent: "A plain line.",
    fallback: "A plain line.",
  },
};

const neutralSkills: SkillGroup[] = [{ name: "A group", items: ["A skill"] }];

/**
 * A synthetic, neutral bundle for rule unit tests: real content changes over time, so it never feeds these tests.
 * Only the fact whitelist is real, because G4 and G5 check against it. Real content has its own integration tests
 * (`source-real.test.ts`, `report.test.ts`).
 */
export function makeBundle(over: Partial<ContentBundle> = {}): ContentBundle {
  return {
    profile: neutralProfile,
    copy: neutralCopy,
    projects: [],
    experience: [],
    education: [
      {
        institution: "A college",
        programme: "A programme",
        score: "cgpa",
        start: "2020",
        end: "2024",
      },
    ],
    achievements: [
      {
        id: "a",
        title: "A title",
        detail: "A plain detail.",
        badge: "A badge",
      },
    ],
    channels: [{ slug: "c", name: "A channel", blurb: "A plain blurb." }],
    reels: [],
    now: {
      updated: "2026-01-01",
      items: [{ title: "A thing", column: "in-progress" }],
    },
    timeline: [
      {
        id: "t",
        title: "A milestone",
        framing: "personal",
        kind: "milestone",
        start: "2024",
      },
    ],
    tour: [],
    pages: neutralPages,
    skills: neutralSkills,
    facts,
    ...over,
  };
}

export function makeCtx(over: Partial<SourceContext> = {}): SourceContext {
  return {
    content: makeBundle(),
    mdx: {},
    publicFiles: [],
    repoFiles: [],
    repoMode: "walk",
    repoImages: [],
    repoTexts: [],
    terms: canaryTerms,
    env: "development",
    ...over,
  };
}
