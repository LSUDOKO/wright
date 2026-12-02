# Day 4 — Automate your factory's first job

Challenge: Discussion #6. Evidence collected 2026-12-01 ~23:30 UTC (2026-12-02 local time).

**Status: PARTIAL** (updated 2026-12-02 06:30 UTC). The workflow is on `main` (PR #20) and, since
PR #31, runs on a Claude subscription token (`CLAUDE_CODE_OAUTH_TOKEN`) as well as an API key. It
has still **never run in Actions**: the secret and the Claude GitHub App are not set up yet. The
same agent prompt and allow-list did run twice from the maintainer's local Claude Code CLI on fresh
tickets (#29: blocker reported; #36: PR #37 merged), see [final.md](final.md). The original
write-up below describes the state on 2026-12-01.

**Original status (2026-12-01): INCOMPLETE.** The trigger and workflow are written and reviewed, but **the automation has
never run**: the workflow is not on `main`, the `ANTHROPIC_API_KEY` secret is not set, and no ticket
was labelled. Step 3 ("Try it") has not happened.

## Steps and evidence

| #   | Step                   | Status     | Evidence                                                                                                                                                                                                                                                                                                                  |
| --- | ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Choose a trigger       | DONE       | Label `ready-for-agent` on an issue (`issues: labeled`). The label exists in the repo. Only senders with the admin or maintain role are accepted.                                                                                                                                                                         |
| 2   | Connect it to the work | PARTIAL    | [`.github/workflows/agent.yml`](https://github.com/LSUDOKO/wright/blob/feat/factory-automation/.github/workflows/agent.yml) in PR [#20](https://github.com/LSUDOKO/wright/pull/20) (ticket [#19](https://github.com/LSUDOKO/wright/issues/19)). Retry limit and hand-over exist; **no Qodo review/fix loop** (see below). |
| 3   | Try it                 | INCOMPLETE | Never run. See output below.                                                                                                                                                                                                                                                                                              |

## What the workflow does (read from the file on `feat/factory-automation`, unchanged from 6190dcd to the current head f07ca83)

1. Gate: the label sender must have role `admin` or `maintain`; the label must still be on the issue.
2. No `ANTHROPIC_API_KEY`: logs a notice and ends green.
3. Counts earlier failed attempts (marker comments). Fails closed if it cannot count.
4. Retry limit: `MAX_ATTEMPTS: "2"`. Each failed run removes `ready-for-agent` and posts a marker
   comment (adding the label again is the retry); at 2 failures it adds `needs-human` and stops.
5. Installs the toolchain and the validation artifacts (`pnpm artifacts --oracle`).
6. Runs `anthropics/claude-code-action@v1` (step timeout 50 min, `--max-turns 80`, an allow-list of
   pnpm/git/gh commands) with a prompt that tells it to read AGENTS.md and
   `docs/factory/quality-gate.md`, work on one branch, run format/lint/typecheck/tests/oracle, and open
   one PR with `Closes #N`. It must never add `ready-for-agent` or `tax-approved`.
7. Checks that an open PR closes the issue; otherwise the attempt counts as failed.

The merge decision stays with the human.

## Real output

```
$ gh run list -R LSUDOKO/wright --workflow agent.yml --limit 5
HTTP 404: workflow agent.yml not found on the default branch (https://api.github.com/repos/LSUDOKO/wright/actions/workflows/agent.yml)
```

Issue events always run the workflow from the default branch, so the workflow cannot fire until PR
#20 is merged.

PR #20 checks (head 1d9feaf; on the newer head f07ca83 the same checks pass and CodeQL still fails): `ci`, `lint, types, tests, build, e2e`,
`validator oracle (KoSIT) agreement`, `tax-guard`: pass; **`CodeQL`: fail** (on 1d9feaf: code-scanning alert 7,
`js/incomplete-multi-character-sanitization` in `factory/scripts/coverage.ts:43`). The Qodo review
session on 1d9feaf is complete, 9 findings, all `implemented` (e.g. 4368b87f "Labelers can start a
privileged agent" → the role gate in step 1; 514f58dc "A count error resets the retry limit" → fail
closed in step 3).

## Gaps against the challenge text

- **No Qodo loop.** The challenge asks the agent to open a PR for Qodo review, investigate findings,
  fix confirmed problems and repeat. `agent.yml` stops after opening the PR; Qodo's hosted review then
  runs on the PR, but nothing in the workflow reads its findings or pushes fixes. A Codebase Wisdom
  `grep` for `qodo` in `.github/**` on that branch finds only the PR template (see day-06.md).
- **Two retry counters.** `agent.yml` allows 2 attempts per issue; `docs/factory/quality-gate.md`
  allows 3 fix rounds per PR. They measure different things, but the difference should be written down.

## Human steps

1. Fix CodeQL alert 7 on PR #20 (or dismiss it with a reason), then merge PR #20.
2. GitHub → Settings → Secrets and variables → Actions → New repository secret
   `ANTHROPIC_API_KEY`.
3. Install the Claude GitHub App on LSUDOKO/wright (the workflow uses the App/OIDC auth so its PRs
   trigger `ci` and `tax-guard`).
4. Create or pick one small ticket (for example a `rule` issue from `pnpm rules-to-issues --apply
--limit 1`), add the label `ready-for-agent`, and follow the run in Actions.
5. Record what started, the PR it opened, CI, the Qodo review, retries, and where it stopped; then
   update this file and post the reply.

## Discussion reply (paste into Discussion #6 after the run; current state shown)

```markdown
Trigger and workflow/source link: label `ready-for-agent` on a GitHub issue → https://github.com/LSUDOKO/wright/blob/feat/factory-automation/.github/workflows/agent.yml (PR https://github.com/LSUDOKO/wright/pull/20)
Ticket and PR (or partial work): partial work only. The workflow itself was built for ticket https://github.com/LSUDOKO/wright/issues/19 in PR #20, which is not merged yet. No ticket has been run through it.
What happened, including checks, Qodo review and retries: the workflow has not run (`gh run list --workflow agent.yml` → 404, not on the default branch). PR #20: CI, oracle and tax-guard pass; CodeQL fails on one alert. Qodo reviewed the workflow itself and raised 9 findings (2 action required: labelers could start a privileged agent; warning-level rules could never pass the gate), all fixed. Retry limit: 2 failed attempts, then `needs-human`.
What still needed me, or where it stopped: it stopped before the first run. It needs me to fix the CodeQL alert and merge PR #20, add the ANTHROPIC_API_KEY secret and the Claude GitHub App, and label one small ticket. The agent also does not yet read and fix Qodo findings on its own PR; that loop is still manual.
```
