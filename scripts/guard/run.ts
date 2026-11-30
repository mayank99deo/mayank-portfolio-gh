// node scripts/guard/run.ts --source | --dist [--root <dir>] [--no-env-file]
//   --root <dir>     check this folder instead of the repo (the pre-commit hook passes an export of the index);
//                    files are then listed by walking the folder, never through git.
//   --no-env-file    do not load .env.local (tests); the lists then come from the process environment only.
// .env.local is always read from this repo's root, whatever --root says.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GuardConfigError } from "./env.ts";
import { loadSourceContext } from "./load-source.ts";
import { format } from "./report.ts";
import { configureReport, reportMode } from "./terms.ts";
import { g1 } from "./rules/g1-scoped.ts";
import { loadDistContext } from "./load-dist.ts";
import { g2, g2Dist } from "./rules/g2-everywhere.ts";
import { g13 } from "./rules/g13-repo.ts";
import { g14, g14Dist } from "./rules/g14-identifiers.ts";
import { g15 } from "./rules/g15-repo-text.ts";
import { g16 } from "./rules/g16-image-meta.ts";
import { g17 } from "./rules/g17-lime.ts";
import { g3 } from "./rules/g3-capability.ts";
import { g4 } from "./rules/g4-facts.ts";
import { g5 } from "./rules/g5-numbers.ts";
import { g6 } from "./rules/g6-dates.ts";
import { g7, g7Dist } from "./rules/g7-links.ts";
import { g8 } from "./rules/g8-public.ts";
import { g9 } from "./rules/g9-todo.ts";
import { g10 } from "./rules/g10-jsonld.ts";
import { g11 } from "./rules/g11-budget.ts";
import { g12 } from "./rules/g12-tone.ts";
import type { DistRule, SourceRule, Terms, Violation } from "./types.ts";

const SOURCE_RULES: SourceRule[] = [
  g1,
  g2,
  g3,
  g4,
  g5,
  g6,
  g7,
  g8,
  g12,
  g13,
  g14,
  g15,
  g16,
  g17,
];
const DIST_RULES: DistRule[] = [g2Dist, g7Dist, g9, g10, g11, g14Dist];

const USAGE =
  "usage: node scripts/guard/run.ts --source | --dist [--root <dir>] [--no-env-file]";

/** List sizes only, so a log shows that the lists loaded without showing them. */
function sizes(t: Terms): string {
  return `scoped ${t.scoped.length} · everywhere ${t.everywhere.length} · employer ${t.employer.length} · allow ${t.scopedCodeAllow.length}`;
}

function report(violations: Violation[]): number {
  for (const v of violations)
    console.log(`${v.level === "warn" ? "warn " : ""}${format(v)}`);
  return violations.filter((v) => v.level === "fail").length;
}

export async function main(argv: string[]): Promise<number> {
  const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
  try {
    const rootAt = argv.indexOf("--root");
    if (rootAt >= 0 && !argv[rootAt + 1]) throw new GuardConfigError(USAGE);
    const root = rootAt >= 0 ? resolve(argv[rootAt + 1]) : repoRoot;
    if (!existsSync(root))
      throw new GuardConfigError("the --root folder does not exist.");

    const envFile = join(repoRoot, ".env.local");
    if (!argv.includes("--no-env-file") && existsSync(envFile))
      process.loadEnvFile(envFile);

    if (argv.includes("--source")) {
      const ctx = await loadSourceContext(root, { walk: rootAt >= 0 });
      configureReport(reportMode(process.env), ctx.terms);
      const fails = report(SOURCE_RULES.flatMap((rule) => rule(ctx)));
      console.log(
        `${fails ? `guard: ${fails} failing` : "guard: source clean"} · ${sizes(ctx.terms)} · files ${ctx.repoFiles.length} · mode ${ctx.repoMode}`,
      );
      return fails ? 1 : 0;
    }
    if (argv.includes("--dist")) {
      const ctx = await loadDistContext(root);
      configureReport(reportMode(process.env), ctx.terms);
      const limit = ctx.budget.baselineGzBytes + ctx.budget.ownGzBytes;
      console.log(
        `guard: dist home-js ${ctx.homeScriptsGzBytes} gz bytes (budget ${limit})`,
      );
      const fails = report(DIST_RULES.flatMap((rule) => rule(ctx)));
      console.log(
        `${fails ? `guard: ${fails} failing` : "guard: dist clean"} · ${sizes(ctx.terms)} · pages ${ctx.pages.length} · texts ${ctx.texts.length}`,
      );
      return fails ? 1 : 0;
    }
    console.error(USAGE);
    return 1;
  } catch (err) {
    if (err instanceof GuardConfigError) {
      console.error(`guard config error: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

process.exitCode = await main(process.argv.slice(2));
