// The /about page's data: chapters with their station boards and project links, education, skills, achievements with
// their fact values, and the beyond-work notes. Pure selectors over /content; no Next imports.
import { pages } from "../../content/pages.ts";
import { copy } from "../../content/site.ts";
import { education } from "../../content/experience.ts";
import { skills } from "../../content/skills.ts";
import { achievements } from "../../content/achievements.ts";
import type { Achievement, Chapter, SkillGroup } from "../../content/schema.ts";
import { getFact, getProject } from "./content.ts";

type Station = (typeof copy.upline)[number];

export type ChapterModel = Chapter & {
  station?: Station;
  link?: { href: string; title: string };
};
export type AchievementModel = Achievement & { value?: string };

export interface AboutPage {
  chapters: ChapterModel[];
  education: { programme: string; institution: string; years: string; score?: string }[];
  skills: SkillGroup[];
  achievements: AchievementModel[];
  beyond: { title: string; body: string }[];
}

export function aboutPage(): AboutPage {
  const chapters = pages.about.chapters.map((c): ChapterModel => {
    const project = c.ref ? getProject(c.ref) : undefined;
    return {
      ...c,
      station: c.board === undefined ? undefined : copy.upline[c.board],
      link: project ? { href: `/work/${project.slug}`, title: project.title } : undefined,
    };
  });
  return {
    chapters,
    education: education.map((e) => ({
      programme: e.programme,
      institution: e.institution,
      years: `${e.start} – ${e.end}`,
      score: e.score ? `CGPA ${getFact(e.score).value}` : undefined,
    })),
    skills,
    achievements: achievements.map((a) => ({ ...a, value: a.fact ? getFact(a.fact).value : undefined })),
    beyond: pages.about.beyond,
  };
}
