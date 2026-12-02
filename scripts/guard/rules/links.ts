import type { Link, Media, Project } from "../../../content/schema.ts";
import type { SourceContext } from "../types.ts";

export interface Located<T> {
  file: string;
  path: string;
  value: T;
}

export function projectLinks(p: Project, i: number): Located<Link>[] {
  const file = "content/projects.ts";
  const base = `projects[${i}]`;
  return [
    ...p.links.map((value, j) => ({
      file,
      path: `${base}.links[${j}]`,
      value,
    })),
    ...(p.releases ?? []).flatMap((r, j) =>
      (r.links ?? []).map((value, k) => ({
        file,
        path: `${base}.releases[${j}].links[${k}]`,
        value,
      })),
    ),
    ...(p.deployments ?? []).flatMap((d, j) =>
      d.link
        ? [{ file, path: `${base}.deployments[${j}].link`, value: d.link }]
        : [],
    ),
  ];
}

/** Every link in the content bundle, with its file and path. */
export function allLinks(ctx: SourceContext): Located<Link>[] {
  const c = ctx.content;
  return [
    ...c.profile.socials.map((value, i) => ({
      file: "content/site.ts",
      path: `profile.socials[${i}]`,
      value: value as Link,
    })),
    {
      file: "content/site.ts",
      path: "profile.phone.tel",
      value: { label: c.profile.phone.display, href: c.profile.phone.tel },
    },
    ...(c.profile.resumePdf
      ? [
          {
            file: "content/site.ts",
            path: "profile.resumePdf.href",
            value: { label: "resume PDF", href: c.profile.resumePdf.href },
          },
        ]
      : []),
    ...c.projects.flatMap(projectLinks),
    ...c.channels.flatMap((ch, i) =>
      "link" in ch && ch.link
        ? [
            {
              file: "content/creator.ts",
              path: `channels[${i}].link`,
              value: ch.link as Link,
            },
          ]
        : [],
    ),
  ];
}

export function projectMedia(p: Project, i: number): Located<Media>[] {
  return p.media.map((value, j) => ({
    file: "content/projects.ts",
    path: `projects[${i}].media[${j}]`,
    value,
  }));
}
