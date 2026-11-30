import { redactorFor } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

const MAX_FILE = 200 * 1024;
const MAX_TOTAL = 1.5 * 1024 * 1024;
// Audio, video, camera photo, design-source, archive and PDF files never belong in the repo (media is hosted remotely).
const BANNED =
  /\.(mp4|m4v|mov|qt|webm|mkv|avi|wmv|flv|mpe?g|3gp|3g2|ogv|mp3|wav|m4a|m4b|aac|flac|ogg|oga|opus|aiff?|wma|amr|heic|heif|psd|ai|zip|rar|7z|tar|gz|tgz|bz2|xz|pdf)$/i;
const BANNED_DETAIL = "media, archive and PDF files do not belong in the repo";

export const g8: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  const reported = new Set<string>();
  const fail = (path: string, detail: string) => {
    reported.add(path);
    out.push({
      rule: "G8",
      level: "fail",
      file: redact(path),
      path: "",
      detail,
    });
  };

  // Repo-wide: tracked or untracked-not-ignored files anywhere.
  for (const path of ctx.repoFiles)
    if (BANNED.test(path)) fail(path, BANNED_DETAIL);
  for (const f of ctx.repoImages)
    if (!reported.has(f.path) && f.bytes > MAX_FILE)
      fail(f.path, `${Math.round(f.bytes / 1024)} KB image exceeds 200 KB`);

  // public/: every file, whatever its type, plus the folder total.
  let total = 0;
  for (const f of ctx.publicFiles) {
    total += f.bytes;
    if (reported.has(f.path)) continue;
    if (BANNED.test(f.path)) fail(f.path, BANNED_DETAIL);
    else if (f.bytes > MAX_FILE)
      fail(f.path, `${Math.round(f.bytes / 1024)} KB exceeds 200 KB`);
  }
  if (total > MAX_TOTAL)
    out.push({
      rule: "G8",
      level: "fail",
      file: "public/",
      path: "",
      detail: `${Math.round(total / 1024)} KB total exceeds 1536 KB`,
    });
  return out;
};
