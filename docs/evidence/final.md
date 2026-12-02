# Final 3 days: finalize your software factory

**Status: DONE**, with one manual trigger. Two fresh tickets went through the factory on
2026-12-02: the first stopped at a real blocker the agent reported, the second ended in a reviewed,
merged PR. The agent ran as the maintainer's local Claude Code CLI (Claude subscription, no API key),
started by hand with the same prompt and tool allow-list as `.github/workflows/agent.yml`, not by the
`ready-for-agent` label in Actions (that needs the `CLAUDE_CODE_OAUTH_TOKEN` secret and the Claude
GitHub App: `docs/HUMAN_TODO.md` items 3–4). Nothing below has been posted.

## Step 1: fresh tickets through the factory

**How it ran.** Tickets come from the factory itself: `pnpm rules-to-issues --apply` turns official
rules that have no fixture yet into `rule` issues. For each ticket the agent ran headless in a clean
worktree of `main`:

```bash
claude -p "$(cat factory-prompt.txt)" --setting-sources project --strict-mcp-config \
  --permission-mode acceptEdits --max-turns 80 --output-format stream-json --verbose \
  --settings '{"includeCoAuthoredBy":false,"attribution":{"commit":"","pr":""}}' \
  --allowedTools "<the allow-list from agent.yml>"
```

`factory-prompt.txt` is the `prompt:` block of `agent.yml` with the issue number filled in.
`--setting-sources project` and `--strict-mcp-config` keep the maintainer's personal settings,
plugins and MCP servers out, close to what the Actions runner sees.

### Run 1: [#29](https://github.com/LSUDOKO/wright/issues/29) BR-01, stopped at a blocker

- 05:57:44–06:00:01 UTC, 25 turns, no PR (correct per prompt rule 6).
- The agent built `fixtures/rules/BR-01/` (CustomizationID removed, and blank) and ran `pnpm oracle`:
  `18 documents, 2 problem(s)`. The in-app validator reported BR-01, but KoSIT matched no Peppol BIS
  scenario: KoSIT chooses the scenario by CustomizationID, so a document that breaks BR-01 is never
  checked. The ticket's acceptance criterion ("fails BR-01 in both layers") cannot be met.
- It deleted the temporary fixture and posted the evidence and three options on the issue:
  [comment](https://github.com/LSUDOKO/wright/issues/29#issuecomment-7336517713).
- **Factory gap found:** `rules-to-issues` should not open tickets for rules that gate KoSIT's
  scenario selection. Left for the maintainer to decide (HUMAN_TODO).

### Run 2: [#36](https://github.com/LSUDOKO/wright/issues/36) BR-06, reviewed PR

- 06:01:45–06:05:32 UTC, 51 turns. PR [#37](https://github.com/LSUDOKO/wright/pull/37), branch
  `rule/br-06-seller-name`, `Closes #36`, no AI attribution lines.
- Change: `fixtures/rules/BR-06/` (valid = builder output, invalid = seller RegistrationName removed,
  trade name kept), a property test (25 generated seller names incl. `& < >`, quotes, non-ASCII) and a
  blank-name test in `src/ubl/build.test.ts`, a BR-06/BR-07 rule comment in `src/ubl/build.ts`.
- The agent's own checks: lint, typecheck, `vitest` 48/48, `pnpm oracle` `17 documents, 0 problem(s)`.
- CI on head 4763ec9: `ci`, `tax-guard`, KoSIT oracle, CodeQL all green.
- Qodo review completed on 4763ec9 with one **informational** finding (7e662ef4: the BR-06 fixture
  helper is the shared sample invoice renumbered). No High/Medium finding, so the gate passed; the
  finding is left open for the maintainer.
- The agent did not run the local `qodo review` itself (that command was not in its allow-list).

### Where a human (or the orchestrating session) stepped in

1. Triage: chose which generated tickets to run (the label step).
2. After run 1, read the blocker and chose a second ticket the oracle can check (BR-06 keeps the
   document XML-Schema-valid).
3. Brought the PR branch up to date with `main` and merged after CI and Qodo were green.
4. Decision the factory could not make: how to cover BR-01 (#29 comment, three options).

## Step 2: fresh setup (done, 2026-12-02)

A clean `git clone` of `main` was set up by following only the README, on the author's machine:

| Step                                                            | Result                                                                                                                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node 22.22.2, pnpm 11.11.0 via corepack, Java 27                | meet the README's prerequisites                                                                                                                                  |
| `pnpm install`                                                  | slow network: two default attempts timed out fetching tarballs; `pnpm install --prefer-offline --network-concurrency 2 --fetch-timeout 300000` finished in 1m46s |
| `pnpm dev`                                                      | downloaded and SHA-256-checked the pinned artifacts, compiled the SEF files, ready on :3000                                                                      |
| `GET /`, `/new`, `/validate`                                    | 200, 200, 200                                                                                                                                                    |
| `POST /api/validate` with `fixtures/rules/BR-CO-15/invalid.xml` | `{"ok":true,"valid":false,"ids":["BR-CO-15"]}`                                                                                                                   |
| `pnpm lint && pnpm typecheck && pnpm test`                      | `Tests 45 passed (45)`                                                                                                                                           |
| `pnpm build && pnpm test:e2e`                                   | `13 passed (6.9s)`                                                                                                                                               |
| `pnpm artifacts --oracle && pnpm oracle`                        | `15 documents, 0 problem(s)`                                                                                                                                     |

Fixed in the guide afterwards: E2E needs the Playwright browser (`pnpm exec playwright install
chromium`). It only passed because Chromium was already cached on the machine; CI installs it
explicitly. Still manual: nothing else.

## Draft reply (Discussion #23)

```markdown
## My project

Repository link (accessible to the judges): https://github.com/LSUDOKO/wright
What the project does and how it works: Invoicewright creates EN 16931 / Peppol BIS 3.0 e-invoices (UBL XML + PDF) for freelancers and small businesses and checks any UBL invoice against the official business rules, by rule ID. Two validation layers run the same official Schematron: SaxonJS in the app, and the KoSIT reference validator in CI; CI fails if they disagree. It is built by "the Wrightshop" factory: the backlog comes from the official rule IDs (`pnpm coverage`, `pnpm rules-to-issues`), an agent works one labelled ticket into one PR, and the definition of done is CI (lint, types, unit/property tests, E2E, axe, KoSIT oracle) plus a Qodo review with no valid High/Medium findings, plus a human `tax-approved` label for anything under `src/tax/`.
What I built or improved during the challenge: everything in the repo (PRs #2–#64): validator in two layers, check page, money/VAT/UBL builder, invoice editor with XML + PDF, optional accounts (Clerk + a Go API on Neon Postgres), factory automation (coverage, rules-to-issues, oracle, qodo-stats), CodeQL, accessibility checks, Checkly monitoring, a new brand and UI, and evidence for days 1–20. Qodo reviewed 20 shipped PRs with 120 findings; 108 were implemented, including all 21 action_required ones (`pnpm qodo-stats --exclude 49`). Claim-by-claim proof: https://github.com/LSUDOKO/wright/blob/main/JUDGES.md
Any assistance I received: Claude Code wrote most of the code under AGENTS.md; Qodo reviewed every PR (local CLI and hosted), and its findings changed the design more than once (PR #53). I decided scope, approvals and merges. Each PR has an "AI-written / human-decided" section.

## My factory run

Fresh ticket: https://github.com/LSUDOKO/wright/issues/36 (BR-06). An earlier fresh ticket, #29 (BR-01), stopped at a real blocker: KoSIT only checks documents that carry the rule's own field, so no fixture can fail BR-01 in both validators; the agent reported it on the issue without opening a PR.
Tests, Qodo review, and PR link (or where the run stopped): https://github.com/LSUDOKO/wright/pull/37: agent ran lint, types, 48 unit/property tests and the KoSIT oracle (17 documents, 0 problems); CI green; Qodo review completed with one informational finding, no High/Medium.
Where I stepped in: the agent was Claude Code CLI on my subscription, started by hand with the workflow's prompt (no API key, so not from Actions yet). I picked the tickets, chose BR-06 after the BR-01 blocker, updated the branch and merged.

## Fresh setup

README or setup guide: https://github.com/LSUDOKO/wright#quick-start
What worked from a clean checkout, what I fixed, and what still needs a manual step: a clean clone followed the README: install, `pnpm dev`, all pages and the API, 45 unit tests, 13 E2E tests, oracle 15 documents / 0 problems. Fixed: the Playwright browser install step was missing from the README. Manual: none beyond the README.
Optional demo or links to earlier challenge submissions: https://invoicewright.vercel.app · evidence for every day in docs/evidence/
```
