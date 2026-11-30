import type { Violation } from "./types.ts";

/** One log line. Rules redact term hits in `file`, `path` and `detail` before returning, so a line never carries a real term. */
export function format(v: Violation): string {
  return `${v.rule} ${v.file} ${v.path} ${v.detail}`;
}
