import type { FactId } from "./facts.ts";

/* ---------- primitives ---------- */
export type Day = `${number}-${number}-${number}`; // "2026-05-22"  (day precision)
export type Month = `${number}-${number}`; // "2025-08"     (month precision)
export type Year = `${number}`; // "2024"        (year precision)
export type When = Day | Month | Year;

export type Track = "build" | "automate" | "create" | "analyse";
export type Framing =
  | "employer"
  | "past-role"
  | "past-venture"
  | "side-project"
  | "open-source"
  | "creator"
  | "collab"
  | "personal";
export type Confidentiality = "public" | "capability-only";
export type Status = "live" | "pilot" | "in-progress" | "archived";
/** Design-token names, not hex values: the visual system owns the colours. */
export type LabelColor = "lime" | "blue" | "marigold" | "slate" | "red" | "violet";

export interface Outcome {
  fact: FactId;
  label?: string;
} // value always comes from facts.ts

export interface Link {
  label: string;
  href: `https://${string}` | `mailto:${string}` | `tel:${string}`; // tel: only for the approved number
  kind?: "repo" | "site" | "demo" | "social" | "doc";
  confirm?: boolean; // local draft marker; the guard refuses to commit it
}

export interface Media {
  kind: "image" | "embed" | "diagram";
  src: string; // https URL on an allowlisted host, or the video/reel id when kind = "embed"
  alt: string;
  public: boolean; // capability-only projects: anything not true fails the build
  provider?: "youtube" | "instagram"; // required when kind = "embed"
  poster?: string; // Blob URL; required for Instagram
  aspect?: "16:9" | "9:16" | "4:5" | "1:1";
  width?: number;
  height?: number; // intrinsic size, for zero layout shift
}

/* ---------- GitHub surfaces ---------- */
export interface Label {
  name: string;
  color: LabelColor;
}

/** Issues section: "what's next" ideas (open) and problems the build solved (closed). */
export interface Issue {
  n: number; // shown as #n: an identifier, not a metric
  title: string;
  state: "open" | "closed";
  labels?: Label[];
  body?: string;
  closedBy?: string; // release tag that solved it
}

/** Releases section: milestones. */
export interface Release {
  tag: string;
  name: string;
  date: When;
  notes: string[];
  kind?: "latest" | "pre-release" | "archived";
  links?: Link[];
}

/** Commits section and activity feed. SHA is derived at build. */
export interface Commit {
  date: When;
  message: string;
  body?: string;
}

/** Actions section: pipeline diagram rendered as a run graph. */
export interface WorkflowJob {
  id: string;
  name: string;
  steps: string[];
  needs?: string[]; // ids of upstream jobs
  tool?: string;
}
export interface Workflow {
  file: string;
  name: string;
  on: string;
  status: "success" | "in-progress" | "queued"; // queued = planned
  jobs: WorkflowJob[];
}

/** Before to after card, rendered as a unified diff (red = manual pain, green = automated result). */
export interface Diff {
  file: string;
  before: string[];
  after: string[];
  facts?: FactId[]; // numbers only through facts
}

/** Deployments sidebar. Inactive deployments show, but never link. */
export interface Deployment {
  env: "production" | "demo" | "archive";
  state: "active" | "inactive";
  link?: Link;
}

export interface RepoMeta {
  name: string; // kebab-case
  // public / public-archive: a public repo the site links (kind "repo").
  // internal: capability-only badge. private: a repo exists, but the site neither links it nor implies it is public.
  // none: there is no code repo.
  visibility: "public" | "public-archive" | "internal" | "private" | "none";
  license?: "MIT" | "Apache-2.0" | "GPL-3.0";
  topics: string[];
}

/** "Month by month" lines at an item's start and end. */
export interface FeedLines {
  start?: string;
  end?: string;
}

/* ---------- Project ---------- */
export interface Project {
  slug: string;
  title: string;
  oneLiner: string;
  tracks: Track[];
  framing: Framing;
  confidentiality: Confidentiality;
  status: Status;
  /** Optional: undated items ship on /work only. */
  dates?: { start: When; end?: When | "present"; updated?: Day };
  period?: string; // optional display override
  role?: string;
  problem?: string;
  built: string[];
  stack: string[]; // ordered, biggest share of the build first
  outcomes: Outcome[];
  links: Link[];
  media: Media[];
  featured: boolean;
  order: number;
  disclaimer?: string;
  /** Pinned-card line, at most 120 characters; the card falls back to oneLiner. */
  summary?: string;
  feed?: FeedLines;
  ticker?: { role: string; text: string };

  repo: RepoMeta;
  readme?: boolean;
  chip?: FactId;
  builtFor?: string;
  parent?: string;
  issues?: Issue[];
  releases?: Release[];
  commits?: Commit[];
  actions?: Workflow[];
  diffs?: Diff[];
  deployments?: Deployment[];
  draft?: boolean;
}

/* ---------- profile-level ---------- */
export interface Profile {
  name: string;
  slug: string;
  headline: string;
  bio: string;
  tagline: string;
  location: "Bangalore, India"; // where he lives now (sidebar, JSON-LD)
  hometown: "Deoghar, Jharkhand"; // where he is from (hero line, About story)
  email: string;
  phone: { display: string; tel: `tel:${string}` }; // published with Mayank's consent (2026-11-30)
  status: { label: string; org: string };
  avatar: { src: string; small: string; face: string; alt: string };
  socials: Link[];
  githubPrimary: string;
  /**
   * Shows links to github.com/<githubPrimary> (his profile and its repos). Off: every such link is left out wherever
   * the site renders links (src/lib/github.ts), and the dist guard fails if one reaches the built pages. Content keeps
   * the links either way.
   */
  showGithub: boolean;
  /**
   * The resume as a PDF, printed from /resume's own print view and hosted on Vercel Blob. `?download=1` makes the
   * store send it as an attachment (the download attribute alone is ignored across origins). `bytes` sizes the link.
   */
  resumePdf?: { href: `https://${string}`; filename: string; bytes: number };
}
/** A framed certificate on /about: a small WebP in public/certificates. */
export interface CertificateImage {
  src: `/certificates/${string}.webp`;
  width: number;
  height: number; // intrinsic size, for zero layout shift
  alt: string;
  caption: string;
}
export interface Achievement {
  id: string;
  title: string;
  detail: string;
  badge: string; // sticker name, e.g. "High Yield"
  fact?: FactId;
  when?: When;
  certificates?: CertificateImage[];
}
export interface Education {
  institution: string;
  programme: string;
  score?: FactId;
  start: Year;
  end: Year;
}
export interface Org {
  name: string;
  monogram: string;
  framing: Framing | "education";
}
export interface Experience {
  id: string;
  short?: string;
  tracks: Track[];
  /** Project slug counted once with this entry. */
  project?: string;
  feed: FeedLines;
  /** "Work in short": one fact for the ticker. */
  ticker?: string;
  org: string;
  role: string;
  framing: Framing;
  confidentiality: Confidentiality;
  dates: { start: When; end?: When | "present" };
  bullets: string[];
  outcomes?: Outcome[];
  show?: boolean;
}
export interface Channel {
  slug: string;
  name: string;
  platform?: "instagram" | "youtube" | "x";
  link?: Link;
  blurb: string;
  status?: Status; // only when Mayank has stated it
}
export interface Reel {
  id: string;
  channel: string;
  title: string;
  provider: "instagram" | "youtube";
  embedId: string;
  poster?: string;
  aspect: "9:16" | "16:9";
  alt: string;
}
export interface NowItem {
  title: string;
  column: "in-progress" | "up-next" | "shipped";
  track?: Track;
  since?: When;
  project?: string;
}
export interface Now {
  updated: Day;
  items: NowItem[];
}

/** Career graph and activity feed. Day precision: cell; month: span; year: feed only. */
export interface TimelineItem {
  id: string;
  title: string;
  track?: Track;
  framing: Framing | "education";
  kind: "span" | "milestone";
  start: When;
  end?: When | "present";
  ref?: string;
  period?: string;
  feed?: FeedLines;
  /** Pencil annotation on the graph. */
  note?: string;
}
export interface TourNote {
  page: "/";
  anchorId: string;
  about: string;
  body: string;
}
export interface NumberRow {
  fact: FactId;
  big?: string;
  text: string;
  href: string;
  link: string;
  quiet?: boolean;
}
/** caption marks exactly one word with *asterisks*. */
export interface ReelCard {
  channel: string;
  caption: string;
  href: string;
}
export interface Station {
  en: string;
  place: string;
  caption: string;
}
/** The "Meet Mayank" reel on Home: a video on his public Blob store and its poster in /public. */
export interface MeetReel {
  /** Exact URL, listed on its own in scripts/guard/links.allow.ts. */
  src: `https://${string}`;
  /** Root-relative WebP, the size of a phone frame. */
  poster: `/${string}`;
  width: number;
  height: number;
  /** Whole seconds, for the clock shown before the file's own metadata arrives. */
  durationS: number;
  title: string;
  /** One line in his voice, under the title. */
  caption: string;
  /** What the reel covers, one plain line each. */
  covers: string[];
  /** A line about sound and captions, under the list. */
  note: string;
  /** Text alternative for the whole video. */
  description: string;
}
export interface Copy {
  heroA: { title: string; body: string };
  heroB: {
    title: string;
    strike: string;
    highlight: string;
    body: string;
    from: string;
    quips: string[];
  };
  heroC: { labels: string[] };
  start: { label: string; links: { label: string; href: string }[] };
  meetReel: MeetReel;
  banner: { lead: string; body: string; yes: string; no: string };
  numbers: NumberRow[];
  reels: ReelCard[];
  upline: Station[];
  composer: { title: string; body: string; placeholder: string; button: string };
  ticket: { next: string };
  signoff: { word: string };
}
export interface Fact {
  value: string;
  label: string;
  note?: string;
  /** Chip label after the value. */
  short?: string;
  display?: "normal" | "subtle";
  confirm?: boolean; // local draft marker; the guard refuses to commit it
}

/* ---------- page copy (content/pages.ts) and skills (content/skills.ts) ---------- */
export type ContactLabelId = "hello" | "collaborate" | "build" | "question";
/** A "What's this about?" label on the contact form. */
export interface ContactLabel {
  id: ContactLabelId;
  name: string;
  description: string;
}
/** One chapter of the About story. */
export interface Chapter {
  id: string;
  title: string;
  period?: string;
  body: string[]; // one string per paragraph
  board?: number; // index into copy.upline: that station board is drawn just before this chapter
  ref?: string; // top-level project slug
}
export interface SkillGroup {
  name: string;
  items: string[];
}
export interface Pages {
  work: { lead: string };
  repo: { archived: string; internal: string };
  creator: {
    wallEmpty: string;
    collabs: string;
    tape: string;
    film: { title: string; logline: string };
  };
  about: {
    title: string;
    lead: string;
    chapters: Chapter[];
    beyond: { title: string; body: string }[];
    wallLead: string;
  };
  now: { lead: string };
  contact: {
    title: string;
    lead: string;
    labels: ContactLabel[];
    sent: string;
    fallback: string;
  };
}
