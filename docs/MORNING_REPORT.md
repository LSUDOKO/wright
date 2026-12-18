# Archived development report, 2026-12-02

Historical provenance only: the checks, deployment statements and tasks below are not current HETIC verification or submission instructions. Use [Testing](TESTING.md), [HETIC status](PROGRESS.md) and [Maintainer checklist](HUMAN_TODO.md) for the current adaptation.

- **Repository:** https://github.com/LSUDOKO/wright
- **Production:** https://invoicewright.vercel.app. **It still serves an older build**: `/new`
  returns 404 there. The agent's `vercel deploy --prod` was refused by its permission classifier.
  Deploying is item 1 in [HUMAN_TODO](HUMAN_TODO.md).
- **Releases:** v0.1.0, v0.2.0 and v0.3.0 are tagged from `main` (see [CHANGELOG](../CHANGELOG.md)).
  v1.0.0 is left for you, after the production deploy.

## Checks on `main` (143ecfd), run by the test-runner agent

| Check                                    | Result                                            |
| ---------------------------------------- | ------------------------------------------------- |
| `pnpm lint`                              | pass, no findings                                 |
| `pnpm typecheck`                         | pass                                              |
| `pnpm format:check`                      | pass                                              |
| `pnpm test`                              | `Test Files 7 passed (7)`, `Tests 45 passed (45)` |
| `pnpm build && pnpm test:e2e`            | `13 passed`, including the axe WCAG A/AA checks   |
| `pnpm artifacts --oracle && pnpm oracle` | `15 documents, 0 problem(s)`                      |

Other checks run tonight:

- gitleaks over all refs: `no leaks found`.
- No `Co-Authored-By: Claude` or "Generated with Claude Code" line in any commit message.
- Lighthouse on the local production build: 98–100 in every category on `/`, `/new` and `/validate`.
- Fresh clone following only the README worked (details in
  [evidence/final.md](evidence/final.md)). One gap was fixed: the Playwright browser install step.

## Phases and challenge days

| Item                                               | Status                                                                               | Evidence                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------- |
| Product: check page, builder, editor, XML + PDF    | DONE (live after you deploy)                                                         | PRs #11, #14, #18                           |
| Factory: coverage, rules-to-issues, agent workflow | DONE in code; the workflow has never run (no API key)                                | PR #20, [factory README](factory/README.md) |
| Quality: CodeQL, axe, Lighthouse, Qodo on every PR | DONE                                                                                 | PRs #16, #22                                |
| README, screenshots, repo homepage and topics      | DONE                                                                                 | PR #26                                      |
| Checkly checks as code                             | PARTIAL: never run on Checkly (needs login)                                          | PR #24, `__checks__/`                       |
| Days 2, 3, 12                                      | DONE                                                                                 | [evidence index](evidence/README.md)        |
| Days 1, 5–11, 13, 18, 20                           | PARTIAL                                                                              | [evidence index](evidence/README.md)        |
| Day 4                                              | PARTIAL: agent ran from the local CLI, not yet from Actions                          | [day-04.md](evidence/day-04.md)             |
| Days 14–17, 19                                     | INCOMPLETE (portal, account, API key or your post)                                   | [evidence index](evidence/README.md)        |
| Final: fresh setup                                 | DONE                                                                                 | [evidence/final.md](evidence/final.md)      |
| Final: fresh-ticket factory run                    | DONE after the maintainer asked: local Claude CLI, #29 blocker, #36 merged as PR #37 | [evidence/final.md](evidence/final.md)      |

## Pull requests

**Merged tonight:** #31 agent workflow on a Claude subscription token, #37 BR-06 (factory run), #18 editor, #20 factory automation, #22 accessibility checks, #23 evidence for
days 1–10, #24 evidence for days 11–20 with the skill and Checkly checks, #26 README. Every one was
merged with `ci` and `tax-guard` green and a completed Qodo review on its head commit, with every
valid finding fixed. Earlier: #2, #11, #14, #16.

**Still open:** the Dependabot PRs. #13 is green. #12 fails CI. #4–#8 need a rebase. Details in
HUMAN_TODO item 18. They were left alone: dependency upgrades are your call.

## Qodo findings not fixed (your decision)

- #18 d7fe8bb3: the in-memory draft fallback versus "localStorage only".
- #22 e1d106e4 (informational): axe `incomplete` results are not gated.
- #2: 350899b7, 632aa3f9, 04fac1b2, e9050c10, 0ae59afe (see HUMAN_TODO item 8).

No dismissals or "mark implemented" writes were made in Qodo.

## Defaults to review

- [ADR 0001](factory/decisions/0001-two-layer-validation.md) and
  [ADR 0002](factory/decisions/0002-validation-artifacts-licensing.md).
- The `src/tax/**` code merged in PR #14 under the one-time pre-authorisation.
- BR-CO-25 (a due date is required when an amount is due) is enforced by the editor only. The rule
  is not in the Peppol 3.0.21 bundle, so neither validator checks it.

## What needs you

[HUMAN_TODO.md](HUMAN_TODO.md), in priority order, with exact commands:

1. deploy;
2. decide how BR-01 is covered (#29);
3. optionally the `CLAUDE_CODE_OAUTH_TOKEN` secret and 4. the Claude GitHub App, so the agent runs from Actions;
4. post the Discussion replies before **2026-12-03 07:59 UTC**;
5. publish the Day 15 post;
6. then reviews, portal steps and housekeeping.

## Not verified

- The production deploy of the current code (blocked, see above).
- The agent workflow (`agent.yml`) has never run in Actions; its prompt ran from the local CLI.
- The Checkly checks have never run on Checkly.
- The Mermaid diagrams were not render-checked on GitHub.
- The fresh setup ran on the author's machine, which already had Chromium cached and part of the
  pnpm store; a new machine needs the Playwright install step now in the README.
