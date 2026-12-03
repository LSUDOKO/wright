# Day 18: turn a red build into useful feedback

**Status: PARTIAL (2026-12-03; see the update at the end).** Qodo's CI-failure feedback (`/checks`) was
removed on 1 October 2026 with "No direct replacement" (Qodo docs), and no automatic CI feedback
appeared on a fresh red build. Every other step ran on throwaway PR #75: real failed job, log check,
Qodo code review of the failing commit, fix, green follow-up run, and Qodo re-review. Earlier
history: the PR #2 failure, its fix and the `/checks` attempt are below.

Challenge text: Discussion #20 (`.cache/challenges/d20.md`).

## Failed job

- PR: [#2 chore: project foundation and validator spike](https://github.com/LSUDOKO/wright/pull/2)
- Failed job: <https://github.com/LSUDOKO/wright/actions/runs/46747810332/job/143002313186>
  (run 46747810332, attempt 1, commit `39fac6c`, 2026-12-01T21:20:49Z)
- Failed stage: job "lint, types, tests, build, e2e", step "Run pnpm typecheck" (a type/build
  failure, not lint). The aggregate job "ci" then failed on "All required jobs passed".

Source log (`gh run view 46747810332 --log-failed`, trimmed):

```
$ tsc --noEmit
##[error]src/app/layout.tsx(21,50): error TS2304: Cannot find name 'LayoutProps'.
[ELIFECYCLE] Command failed with exit code 2.
##[error]Process completed with exit code 2.
```

## Diagnosis from the source logs (not from Qodo)

`LayoutProps` is a global type that `next typegen` writes into `.next/types`. A clean CI checkout
has no `.next` folder, so `tsc --noEmit` cannot see it (this is the reasoning in the fix commit's
message, written by the coding agent at the time). A missing build step, not an application bug.

## Follow-up

- Fix commit `b7d6b80` "ci: generate Next.js route types before typecheck":

  ```diff
  -    "typecheck": "tsc --noEmit",
  +    "typecheck": "next typegen && tsc --noEmit",
  ```

- Follow-up run on `b7d6b80`, attempt 1: <https://github.com/LSUDOKO/wright/actions/runs/46748092908>,
  all jobs success: "lint, types, tests, build, e2e"
  (<https://github.com/LSUDOKO/wright/actions/runs/46748092908/job/143003344070>), "validator oracle
  (KoSIT) agreement", "tax-guard", "ci".
- Qodo review on the fix commit: the hosted Qodo review on PR #2 was posted on `b7d6b80`
  (review 6140447094, 2026-12-01T21:26:34Z) and continued over later heads; PR #2 merged after
  further fix rounds. Two PR #2 findings stay open on purpose for the maintainer: `0272d724` and
  `04fac1b2` (`docs/HUMAN_TODO.md` items 5-6).
- The same script is on `main` today: `pnpm typecheck` passed on this branch (`next typegen && tsc
--noEmit`, "✓ Types generated successfully").

## Human steps

1. On PR #2 (merged; if Qodo does not answer on a merged PR, say so), comment exactly:

   ```text
   /checks "https://github.com/LSUDOKO/wright/actions/runs/46747810332/job/143002313186"
   ```

2. Risk to check: Qodo's default `excluded_checks_list` is `["lint"]`, and this job's name
   contains "lint" ("lint, types, tests, build, e2e"). If Qodo skips the job, record that limit
   instead of claiming analysis.
3. Compare Qodo's failed stage, test/job name, summary and error lines with the source log above.
   Write down any mismatch before anyone edits code.
4. Give the coding agent the job URL, commit `39fac6c`, Qodo's feedback and the log excerpt, and
   ask it to investigate one cause. The fix and follow-up run already exist, so the honest framing
   is "does Qodo's feedback point to the same cause the logs did?"
5. Fill the reply.

## Discussion reply

```markdown
## Failed job

Project/repository and PR URL: Invoicewright, https://github.com/LSUDOKO/wright/pull/2
Original failed Actions job URL, attempt, and commit: https://github.com/LSUDOKO/wright/actions/runs/46747810332/job/143002313186, attempt 1, 39fac6c
Failed stage and test/job name: job "lint, types, tests, build, e2e", step "Run pnpm typecheck"
Relevant source log excerpt (redacted): `src/app/layout.tsx(21,50): error TS2304: Cannot find name 'LayoutProps'.` then `[ELIFECYCLE] Command failed with exit code 2.`

## Qodo feedback and verification

Qodo CI failure feedback link or redacted excerpt: INCOMPLETE, /checks not requested yet
What matched the source logs: INCOMPLETE
Any mismatch, missing context, or unproven cause: INCOMPLETE (watch: the job name contains "lint", Qodo's default excluded_checks_list)
Evidence passed to my coding agent: the job URL, commit 39fac6c and the log excerpt above (Qodo feedback not yet)
Coding agent diagnosis and supporting evidence: LayoutProps is a global type written by `next typegen` into .next/types; a clean CI checkout has no .next, so tsc fails. Supported by the log line and by the fix turning the job green.

## Follow-up run

Next step taken and why (fix, rerun, or no code change): fix, the cause was a missing build step, not flakiness
Changed commit (or unchanged commit for a rerun): b7d6b80 ("typecheck": "next typegen && tsc --noEmit")
Relevant checks and Qodo review for any code fix (including unresolved findings): all CI jobs green on b7d6b80; hosted Qodo review posted on b7d6b80 (review 6140447094); PR #2 went through further review rounds before merge; two PR #2 findings are deliberately left open for the maintainer: 0272d724 (CEN-only fixtures fail the oracle gate) and 04fac1b2 (aggregate ci vs tax-guard), see docs/HUMAN_TODO.md items 5-6
Subsequent job URL, attempt, commit, and actual result: https://github.com/LSUDOKO/wright/actions/runs/46748092908/job/143003344070, attempt 1, b7d6b80, success
What the subsequent logs show and what remains unresolved: typecheck passes after typegen; unresolved: Qodo's CI failure feedback was never compared with the logs
Status (COMPLETE or INCOMPLETE) and reason: INCOMPLETE, Qodo /checks feedback not requested yet
If blocked, what was missing and where I stopped: posting the /checks comment on the PR (maintainer step)
```

## Update 2026-12-02: `/checks` posted, Qodo says deprecated

- Posted on PR #2: <https://github.com/LSUDOKO/wright/pull/2#issuecomment-7338688377> (`/checks "https://github.com/LSUDOKO/wright/actions/runs/46747810332/job/143002313186"`).
- Qodo's reply, 7 seconds later: the `/checks` command "was deprecated on the 1st of October 2026 and is no longer available".
- Honest result: the CI-failure feedback step cannot be completed with `/checks`. The diagnosis in this file stays labelled "from the source logs".

## Update 2026-12-03: no replacement for `/checks`; a new red build run through Qodo review

All times UTC.

**Qodo has no replacement for `/checks`.**

- Qodo's reply on PR #2 links to <https://docs.qodo.ai/sunsetting-legacy-v1-commands>. Its "Batch 2"
  table (removed 1 October 2026) lists `checks` with the v2 alternative "**No direct replacement**".
- The CI-failure feedback guide still describes automatic feedback when a PR has failed checks.
  Below I tested whether anything like it still appears.

**The run, on throwaway PR [#75](https://github.com/LSUDOKO/wright/pull/75)** (closed unmerged, branch
deleted):

1. **Red build at 05:36.** Commit `e103848` adds one deliberately wrong test: banker's rounding,
   expecting 0.125 to round to 0.12.
   - Failed job: <https://github.com/LSUDOKO/wright/actions/runs/47043861948/job/144038645649>,
     attempt 1. Job "lint, types, tests, build, e2e", step "Unit + property tests". The aggregate `ci`
     job then failed on "All required jobs passed".
   - Source log (`gh run view 47043861948 --log-failed`, ANSI codes removed):

     ```text
      FAIL  src/money/day18-red.test.ts > day 18 red build > expects banker's rounding (wrong on purpose: …)
     Expected: "0.12"
     Received: "0.13"
           Tests  1 failed | 97 passed (98)
     ##[error]AssertionError: expected '0.13' to be '0.12' // Object.is equality
     ##[error]Process completed with exit code 1.
     ```

2. **What Qodo posted.**
   - While the PR was a draft (05:36 to 06:01), Qodo posted nothing.
   - At 06:01 I marked it ready for review. By 06:02 Qodo had posted:
     - a PR summary ([#issuecomment-7369378487](https://github.com/LSUDOKO/wright/pull/75#issuecomment-7369378487));
     - a code review ([#issuecomment-7369382701](https://github.com/LSUDOKO/wright/pull/75#issuecomment-7369382701))
       with one finding, `c93dd33b` (informational): "Red test fails the CI test job on purpose". Its
       text: "`round` in src/money/round.ts rounds half away from zero, so it returns "0.13" and the it
       block fails". Its agent prompt says: "Do not change `round` to satisfy the test".
   - **No CI-failure feedback appeared.** There was no failed-stage, job-name or extracted-log block.
     Qodo reached its explanation by reading the code, not the Actions log.
3. **Checked against the source log.**
   - Matches: the failing test, the expected and received values, and the cause (the test is wrong,
     `round()` is correct).
   - Missing compared with `/checks`: the job URL, the step name ("Unit + property tests") and the
     log lines. I took those from the log myself.
4. **Finding: Qodo auto-approved the red PR.** At 06:02:17 Qodo **approved** the PR on `e103848`
   ("Matched workflow `Auto-approve low-risk PRs` … no findings at severity Remediation recommended or
   higher and Merge Risk is at most low"), while `ci` was red.
   - What stops a merge here is the branch protection on `main`, which requires `ci`, not Qodo's
     approval.
   - The approval workflow does not look at CI status. That is a gap to close in the Qodo workflow
     (human step).
5. **Coding agent diagnosis and next step.**
   - Diagnosis: the test is wrong and the code is right. This is the documented decision from Day 17:
     half away from zero, 0.125 to 0.13.
   - Fix: commit `9d44fe3` removes the test. No application code changed.
6. **Follow-up.**
   - Job <https://github.com/LSUDOKO/wright/actions/runs/47047174890/job/144049727240>, attempt 1,
     `9d44fe3`: **success**. `ci` and all other checks passed.
   - Qodo review on `9d44fe3`: run 2283354, `completed`, `review_complete: true`. Finding `c93dd33b`
     moved to `implemented` by Qodo's own re-review, with 0 open findings.
   - PR closed unmerged at 06:06:54.

**Status: PARTIAL.** The challenge's core step, Qodo's CI-failure feedback, can no longer be run:
`/checks` is removed with no replacement, and no automatic feedback appeared. Every other step was
done on a fresh red build. Qodo's code review is the closest substitute, and it diagnosed the same
cause from the code.

### Discussion reply (2026-12-03, replaces the one above)

```markdown
## Failed job

Project/repository and PR URL: Invoicewright, https://github.com/LSUDOKO/wright/pull/75 (throwaway, closed unmerged)
Original failed Actions job URL, attempt, and commit: https://github.com/LSUDOKO/wright/actions/runs/47043861948/job/144038645649, attempt 1, e103848
Failed stage and test/job name: job "lint, types, tests, build, e2e", step "Unit + property tests", test "day 18 red build > expects banker's rounding"
Relevant source log excerpt (redacted): Expected: "0.12" / Received: "0.13" / Tests 1 failed | 97 passed (98) / AssertionError: expected '0.13' to be '0.12'

## Qodo feedback and verification

Qodo CI failure feedback link or redacted excerpt: none possible. /checks returns "deprecated on the 1st of October 2026" (PR #2), and Qodo's sunsetting page lists checks as "No direct replacement". No automatic CI feedback appeared on #75. Closest substitute: Qodo's code review finding c93dd33b, "Red test fails the CI test job on purpose" (https://github.com/LSUDOKO/wright/pull/75#issuecomment-7369382701)
What matched the source logs: the failing test, expected 0.12 vs received 0.13, and the cause (round() rounds half away from zero)
Any mismatch, missing context, or unproven cause: Qodo reasoned from the code, not the log; it gave no job URL, step name or log lines. Qodo also auto-approved the PR (workflow "Auto-approve low-risk PRs") while CI was red; only branch protection on `ci` blocked a merge
Evidence passed to my coding agent: the job URL, e103848, the log excerpt and Qodo's finding
Coding agent diagnosis and supporting evidence: the test is wrong, the code is right (documented half-away-from-zero decision, Day 17; unit test asserts 0.125 -> 0.13)

## Follow-up run

Next step taken and why (fix, rerun, or no code change): fix the test (remove it); no application code change
Changed commit (or unchanged commit for a rerun): 9d44fe3
Relevant checks and Qodo review for any code fix (including unresolved findings): all CI checks pass; Qodo review run 2283354 on 9d44fe3 completed, review_complete true, c93dd33b implemented, 0 open
Subsequent job URL, attempt, commit, and actual result: https://github.com/LSUDOKO/wright/actions/runs/47047174890/job/144049727240, attempt 1, 9d44fe3, success
What the subsequent logs show and what remains unresolved: unit + property tests pass. Unresolved: Qodo CI-failure feedback no longer exists; Qodo's auto-approve rule ignores CI status
Status (COMPLETE or INCOMPLETE) and reason: INCOMPLETE for the Qodo CI-feedback step (removed, no replacement); every other step completed on a fresh red build
If blocked, what was missing and where I stopped: Qodo's /checks / CI-failure feedback feature
```
