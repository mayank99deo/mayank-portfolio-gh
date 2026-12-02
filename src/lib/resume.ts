// The resume as plain data, and the same data as the resume.md shown under "Plain text". Server only: it reads
// /content, so islands never import it (src/lib/islands.test.ts).
import { profile } from "../../content/site.ts";
import { education, experience } from "../../content/experience.ts";
import { skills } from "../../content/skills.ts";
import { achievements } from "../../content/achievements.ts";
import type { FactId } from "../../content/facts.ts";
import { chipText } from "./cards.ts";
import { getFact, getFeatured } from "./content.ts";
import { periodLabel } from "./dates.ts";
import { shownLinks } from "./github.ts";

export interface ResumeLink {
  label: string;
  href: string;
  /** The address without its scheme, as printed on paper. */
  text: string;
}

export interface ResumeModel {
  header: {
    name: string;
    headline: string;
    location: string;
    email: { text: string; href: string };
    phone: { display: string; tel: string };
    links: ResumeLink[];
  };
  experience: {
    id: string;
    role: string;
    org: string;
    periodLabel: string;
    bullets: string[];
    outcomes: string[];
  }[];
  work: {
    slug: string;
    title: string;
    summary: string;
    chip?: string;
    href: string;
  }[];
  education: {
    programme: string;
    institution: string;
    period: string;
    score?: string;
  }[];
  skills: { name: string; items: string[] }[];
  achievements: string[];
}

/** A link as printed on paper: without "https://", a leading "www." or a trailing slash. */
function bare(href: string): string {
  return href.replace(/^https:\/\/(?:www\.)?/, "").replace(/\/$/, "");
}

/** "800+ users": a fact's value, then its label. */
function factLine(id: FactId): string {
  const f = getFact(id);
  return `${f.value} ${f.label}`;
}

/** "CGPA 7.12 (absolute)": the label's first word, the value, then the rest of the label. */
function scoreLine(id: FactId): string {
  const f = getFact(id);
  const [head, ...rest] = f.label.split(" ");
  return [head, f.value, ...rest].join(" ");
}

/** An achievement's title, with its fact's value after it unless the title already says it. */
function achievementLine(a: (typeof achievements)[number]): string {
  if (!a.fact) return a.title;
  const f = getFact(a.fact);
  if (a.title.includes(f.value)) return a.title;
  return `${a.title} · ${f.short ? `${f.value} ${f.short}` : f.value}`;
}

export function resumeModel(): ResumeModel {
  return {
    header: {
      name: profile.name,
      headline: profile.headline,
      location: profile.location,
      email: { text: profile.email, href: `mailto:${profile.email}` },
      phone: { display: profile.phone.display, tel: profile.phone.tel },
      links: shownLinks(profile.socials).map((s) => ({
        label: s.label,
        href: s.href,
        text: bare(s.href),
      })),
    },
    experience: experience
      .filter((e) => e.show !== false)
      .toSorted((a, b) => (a.dates.start < b.dates.start ? 1 : -1))
      .map((e) => ({
        id: e.id,
        role: e.role,
        org: e.org,
        periodLabel: periodLabel(e.dates.start, e.dates.end),
        bullets: e.bullets,
        outcomes: (e.outcomes ?? []).map((o) => factLine(o.fact)),
      })),
    work: getFeatured().map((p) => ({
      slug: p.slug,
      title: p.title,
      summary: p.summary ?? p.oneLiner,
      ...(p.chip ? { chip: chipText(p.chip) } : {}),
      href: `/work/${p.slug}`,
    })),
    education: education.map((e) => ({
      programme: e.programme,
      institution: e.institution,
      period: periodLabel(e.start, e.end),
      ...(e.score ? { score: scoreLine(e.score) } : {}),
    })),
    skills: skills.map((g) => ({ name: g.name, items: [...g.items] })),
    achievements: achievements.map(achievementLine),
  };
}

/** The resume as Markdown: the resume.md that "Plain text" shows and Copy copies. */
export function resumeText(m: ResumeModel): string {
  const h = m.header;
  const out: string[] = [
    `# ${h.name}`,
    "",
    h.headline,
    // The address never starts a line: the page payload escapes the line break before it as "\n", and "n" plus the
    // address would read as a different address to the guard's identifier scan.
    [
      h.location,
      h.email.text,
      h.phone.display,
      ...h.links.map((l) => l.text),
    ].join(" · "),
    "",
    "## Experience",
  ];
  for (const e of m.experience)
    out.push(
      "",
      `### ${e.role} · ${e.org}`,
      e.periodLabel,
      "",
      ...e.bullets.map((b) => `- ${b}`),
      ...e.outcomes.map((o) => `- **${o}**`),
    );
  out.push("", "## Selected work", "");
  for (const w of m.work)
    out.push(`- **${w.title}**${w.chip ? ` (${w.chip})` : ""}: ${w.summary}`);
  out.push("", "## Education", "");
  for (const e of m.education)
    out.push(
      `- ${[e.programme, e.institution, e.period, e.score].filter(Boolean).join(" · ")}`,
    );
  out.push("", "## Skills", "");
  for (const g of m.skills) out.push(`- ${g.name}: ${g.items.join(", ")}`);
  out.push("", "## Achievements", "");
  for (const a of m.achievements) out.push(`- ${a}`);
  return `${out.join("\n")}\n`;
}

/** A file size as people read it on a link: "255 KB" (decimal, as Finder shows it), "1.2 MB" from a megabyte up. */
export function fileSize(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
  return `${(bytes / 1_000_000).toFixed(1).replace(/\.0$/, "")} MB`;
}
