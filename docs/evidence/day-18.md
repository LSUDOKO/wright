# Day 18: turn a red build into useful feedback

**Status: PARTIAL (Qodo part unavailable).** The failed job, its logs, the fix and the green follow-up run are real. The `/checks` request was posted on 2026-12-02, and Qodo answered that the command was deprecated on 1 October 2026 (below). So no Qodo CI feedback exists for this job; the diagnosis came from the source logs.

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
