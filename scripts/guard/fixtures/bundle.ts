import { facts } from "../../../content/facts.ts";
import { publicEverywhere, buzzwords } from "../terms.public.ts";
import type { ContentBundle, SourceContext, Terms } from "../types.ts";
import type { Experience, Profile, Project } from "../../../content/schema.ts";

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
  avatar: { src: "/avatar.webp", alt: "A plain avatar" },
  socials: [],
  githubPrimary: "demo",
};

// Same shape as the site copy; the real copy is literal-typed, hence the cast.
const neutralCopy = {
  heroA: { title: "A title", body: "A plain body.", tagline: "A tagline." },
  heroB: { title: "A title", body: "A plain body." },
  heroC: { labels: ["Alpha", "Beta"], title: "A title", body: "A plain body." },
  contactCta: { title: "A title", body: "A plain body." },
  signoff: { word: "Word", line: "A plain line" },
} as unknown as ContentBundle["copy"];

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
