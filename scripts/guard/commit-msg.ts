// commit-msg hook: node scripts/guard/commit-msg.ts [--verbatim] [--no-env-file] <message-file>
//   --verbatim      scan every line (pre-push: stored messages have no comment lines left to drop)
//   --no-env-file   do not load .env.local (tests)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GuardConfigError, loadTerms } from "./env.ts";
import { scanMessage } from "./message.ts";
import { format } from "./report.ts";
import { configureReport, reportMode } from "./terms.ts";

/** git's comment prefix: core.commentString, then core.commentChar, else "#" ("auto" also falls back to "#"). */
function commentChar(cwd: string): string {
  for (const key of ["core.commentString", "core.commentChar"]) {
    try {
      const v = execFileSync("git", ["config", "--get", key], {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).replace(/\n$/, "");
      if (v && v !== "auto") return v;
      if (v === "auto") return "#";
    } catch {
      /* not set */
    }
  }
  return "#";
}

function main(argv: string[]): number {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  try {
    const envFile = join(root, ".env.local");
    if (!argv.includes("--no-env-file") && existsSync(envFile))
      process.loadEnvFile(envFile);
    const file = argv.filter((a) => !a.startsWith("--"))[0];
    if (!file)
      throw new GuardConfigError(
        "usage: node scripts/guard/commit-msg.ts [--verbatim] [--no-env-file] <message-file>",
      );
    const terms = loadTerms(process.env);
    configureReport(reportMode(process.env), terms);
    const violations = scanMessage(
      readFileSync(file, "utf8"),
      terms,
      { commentChar: argv.includes("--verbatim") ? null : commentChar(root) },
    );
    for (const v of violations) console.error(format(v));
    if (violations.length)
      console.error(
        `commit-msg guard: ${violations.length} failing; reword the message`,
      );
    return violations.length ? 1 : 0;
  } catch (err) {
    if (err instanceof GuardConfigError) {
      console.error(`guard config error: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

process.exitCode = main(process.argv.slice(2));
