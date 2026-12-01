# Engineering notes

Commands (pnpm 12 via Corepack, Node 24):

- `pnpm dev` start the dev server
- `pnpm build` production build
- `pnpm lint` ESLint
- `pnpm typecheck` `tsc --noEmit`
- `pnpm test` Node test runner over `scripts/**/*.test.ts` and `src/lib/**/*.test.ts`
- `pnpm guard` / `pnpm guard:dist` content guardrail (source / built output)

Folder map:

- `src/app` routes, layout, global styles
- `src/lib` shared logic and its tests
- `content` typed content files (`@content/*` alias)
- `scripts` build-time tooling and guard
- `public` static assets

CI (`.github/workflows/ci.yml`): every push to `dev` runs lint, typecheck, test and build (the guard runs inside the
build). Pull requests to `main` and manual runs (`gh workflow run ci --ref dev`) add Playwright and axe, then Lighthouse
CI, from the separate `e2e/` package, once per batch. Browsers and Lighthouse run only there, never on a dev machine. Actions logs are public, so the guard prints rule IDs, list sizes
and term indices (`S#k`) there, never letters (`GUARD_REPORT=index`, forced on GitHub Actions). The private lists come
from repository secrets with the same names as `.env.local`. Actions are pinned to full commit SHAs.

Islands and content:

- An island is a React component that runs in the browser (its file starts with the browser-component directive). It
  lives only in `src/components/islands/`, takes plain strings and numbers as props, and never imports `content/*` or
  `src/lib/content.ts`.
- No providers at the root, no `useSearchParams`, `cookies()` or `headers()`; pages export `dynamic = "error"`.
- Every sentence about Mayank and every number lives in `/content`; components hold UI labels only.

Rules:

- Content claims use FactIds.
- Commit with the noreply identity (already set in local git config).
- `pnpm install` turns on the git hooks in `.githooks/` (pre-commit checks the staged files, commit-msg the message,
  pre-push the identity, messages and tree of every pushed commit). Never bypass them with `--no-verify`.
- Never commit `private/` or any `.env*` except `.env.example`.

@private/PORTFOLIO_BRIEF.md
@private/specs/2026-11-28-github-portfolio-design.md
