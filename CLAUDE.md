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

Rules:

- Content claims use FactIds.
- Commit with the noreply identity (already set in local git config).
- `pnpm install` turns on the git hooks in `.githooks/` (pre-commit checks the staged files, commit-msg the message,
  pre-push the identity, messages and tree of every pushed commit). Never bypass them with `--no-verify`.
- Never commit `private/` or any `.env*` except `.env.example`.

@private/PORTFOLIO_BRIEF.md
@private/specs/2026-11-28-github-portfolio-design.md
