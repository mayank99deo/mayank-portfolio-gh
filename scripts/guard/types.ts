import type * as experienceMod from "../../content/experience.ts";
import type * as creator from "../../content/creator.ts";
import type {
  Copy,
  Profile,
  Achievement,
  Now,
  TimelineItem,
  TourNote,
  Project,
  Pages,
  SkillGroup,
} from "../../content/schema.ts";
import type { facts } from "../../content/facts.ts";

export type RuleId =
  | "G1"
  | "G2"
  | "G3"
  | "G4"
  | "G5"
  | "G6"
  | "G7"
  | "G8"
  | "G9"
  | "G10"
  | "G11"
  | "G12"
  | "G13"
  | "G14"
  | "G15"
  | "G16"
  | "G17";

export interface Violation {
  rule: RuleId;
  level: "fail" | "warn";
  file: string;
  path: string;
  detail: string;
}

export interface Terms {
  publicEverywhere: string[];
  buzzwords: string[];
  scoped: string[];
  everywhere: string[];
  employer: string[];
  /** Private phrases blanked before the scoped scan of code, root docs, paths and commit messages. Empty means none. */
  scopedCodeAllow: string[];
}

export type GuardEnv = "production" | "preview" | "development"; // from VERCEL_ENV; unset means "development"

export interface ContentBundle {
  profile: Profile;
  copy: Copy;
  projects: Project[];
  experience: typeof experienceMod.experience;
  education: typeof experienceMod.education;
  achievements: Achievement[];
  channels: typeof creator.channels;
  reels: typeof creator.reels;
  now: Now;
  timeline: TimelineItem[];
  tour: TourNote[];
  pages: Pages;
  skills: SkillGroup[];
  facts: typeof facts;
}

export interface SourceContext {
  content: ContentBundle;
  mdx: Record<string, string>; // case-study slug to raw MDX source
  publicFiles: { path: string; bytes: number }[];
  repoFiles: string[]; // tracked and untracked-not-ignored paths (git), or every file under the root (walk)
  repoMode: "git" | "walk"; // how repoFiles was listed
  repoImages: { path: string; bytes: number; data: Uint8Array }[]; // image files among repoFiles, with sizes and bytes
  repoTexts: { path: string; text: string }[]; // text files among repoFiles (see load-source.ts for skips)
  terms: Terms;
  env: GuardEnv;
}

export type SourceRule = (ctx: SourceContext) => Violation[];

export interface DistContext {
  pages: { route: string; html: string }[];
  texts: { path: string; text: string }[];
  homeScriptsGzBytes: number;
  budget: { baselineGzBytes: number; ownGzBytes: number };
  terms: Terms;
  env: GuardEnv;
  /** His GitHub handle while profile.showGithub is off: no link to it may reach the built output (G7). */
  hiddenGithub?: string;
}

export type DistRule = (ctx: DistContext) => Violation[];
