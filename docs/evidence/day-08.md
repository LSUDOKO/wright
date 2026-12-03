# Day 8 — Review before you commit

Challenge: Discussion #10. Done 2026-12-01 ~23:30-23:55 UTC (2026-12-02 local time).

**Status: DONE (2026-12-03, see the update at the end: a code change on PR #70).** Earlier status, kept for the record: PARTIAL. A real Qodo local review ran on uncommitted staged and unstaged changes, with
the task requirements and decisions as context; findings were investigated, fixed and the review was
re-run before committing. The limit: the task was **this docs task** (writing the Day 1-10 evidence
files), not a code ticket from the backlog. Earlier local reviews on code (PR #2, #14, #18) did
happen, but their stored results expire after 1 hour, so their staged/unstaged scope cannot be
re-verified now.

## Task and review scope

- Task: write honest evidence files `docs/evidence/day-01.md` … `day-10.md` for challenge Days 1-10
  (requirements given by the user: every link and quoted output verified or actually run; steps that
  need the portal or the user marked INCOMPLETE; no personal data; follow each day's template).
- Diff reviewed, against `origin/main` 7352b61, nothing committed:
  - **staged** (`git add`): `day-01.md` … `day-05.md`
  - **unstaged** (intent-to-add, `git add -N`): `day-06.md`, `day-07.md`, `day-10.md`
- Context file (`--context-file`): 4 decisions (user and agent), notes on how the facts were
  collected, and what to check (unsupported claims, broken links, overstated status lines).

```
$ git status --short
A  docs/evidence/day-01.md
A  docs/evidence/day-02.md
A  docs/evidence/day-03.md
A  docs/evidence/day-04.md
A  docs/evidence/day-05.md
 A docs/evidence/day-06.md
 A docs/evidence/day-07.md
 A docs/evidence/day-10.md

$ qodo review --target main --context-file <scratchpad>/ctx.json --json
Reviewing LSUDOKO/wright @ 7352b61fa (origin/main) — 67494B of local changes · auto depth (base cloned by the reviewer)
Full review: no saved checkpoint is available.
```

## Findings (round 1: 7) and responses

| Finding  | Level / category                          | Finding (Qodo's title)                                              | What the evidence showed                                                                                                                     | Response                                                                                                    |
| -------- | ----------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 7ece1c08 | remediation_recommended / Correctness     | Day 10 status calls a bypassed tax gate done                        | True: the challenge says merge "when the gates pass and your project's approval requirements are met"; Gate E was not met by a human         | **Fixed**: Day 10 status is now PARTIAL with the reason                                                     |
| 8c3381ac | remediation_recommended / Correctness     | Day 10 counts two action-required findings where Day 3 counts three | True, and the root cause was upstream: I copied "2 action required" from the PR #14 body; Qodo's record has 3 (c63157cd, 878c435f, 5c53685e) | **Fixed** in Day 3 and Day 10; Day 3 now notes the PR body undercounts                                      |
| 2d147506 | remediation_recommended / Observability   | Day 3 quoted test output does not match the command it claims       | True: the block was `grep`-filtered and trimmed without saying so                                                                            | **Fixed**: the command now shows the `grep`, `...` marks left-out lines, and the full run (32/32) is quoted |
| 6baccbee | remediation_recommended / Correctness     | Evidence dated 2026-12-02 is after today's date                     | Half right: local time was 2026-12-02 (UTC+05:30), UTC was 2026-12-01 ~23:30. The files mixed the two                                        | **Fixed**: every file now gives UTC and says local time in brackets                                         |
| c9cbe385 | remediation_recommended / Maintainability | Day 10 links to a Day 9 file that is not in the PR                  | True at review time: day-09.md was not written yet                                                                                           | **Fixed**: day-09.md written                                                                                |
| 831617dc | informational / Correctness               | Day 7 cites a HUMAN_TODO item that does not cover one finding       | True: HUMAN_TODO has no entry for e9050c10                                                                                                   | **Fixed**: Day 7 says so and points to the PR #2 body                                                       |
| 36ee1785 | informational / Maintainability           | Proposed AGENTS.md diff has a bare @@ line                          | True: not a valid patch                                                                                                                      | **Fixed**: replaced by two paste-ready text blocks                                                          |

Qodo's summary comment (verbatim, first sentences): "The main problems are in the status lines and in
the quoted outputs, not the code, since this PR is docs-only. Several items are not verifiable from
this repo (GitHub, Qodo, CI state), so I checked only the internal claims …"

**Most useful finding:** 8c3381ac. Copying a number from a PR description instead of Qodo's own
record had already put a wrong count into two evidence files.

## Rerun after fixes

Round 2, still uncommitted (day-01 to day-05 staged with newer unstaged edits on top; day-06 to
day-10 unstaged), with an updated context file whose `recent_work` lists the fixes:

```
$ qodo review --target main --context-file <scratchpad>/ctx2.json --json
Reviewing LSUDOKO/wright @ 7352b61fa (origin/main) — 86283B of local changes · auto depth (base cloned by the reviewer)
```

Result (`finding_state`, mode `incremental` from the round-1 checkpoint):

```
{"complete":true,"introduced":1,"resolved":7,"still_open":0,"dismissed":0,
 "resolved_ids":["c9cbe385","7ece1c08","8c3381ac","2d147506","6baccbee","831617dc","36ee1785"]}
```

All 7 round-1 findings resolved. One new finding: `26c8cbc4` (remediation_recommended / Correctness)
"Unfilled placeholders ship in the Day 8 and Day 9 evidence" — valid and expected (the placeholders
were left on purpose for this result, and the context file said so). **Fixed** by writing this
section and the matching lines in day-09.md.

Round 3, after filling the placeholders and running `pnpm format` (still uncommitted, 90171B of
local changes, context file `ctx3.json`):

```
{"complete":true,"introduced":[],"resolved":["26c8cbc4"],"still_open":[],"dismissed":0}
```

Qodo's comment: "Nothing to comment." **The gate is met: no open findings.** Only this round-3
paragraph and the matching lines in the replies of day-08.md and day-09.md were written after the
last review; they were not reviewed again.

## Earlier local reviews on code (not re-verifiable)

- PR #2: local op `3d26823e`, "6 findings, 3 fixed (7e9f3c94, 832ee3d6, 77e1037d)", 3 kept
  (PR #2 body).
- PR #14: local ops `a38b5324`, `ea062d86`; fix commit acf16f8 "fix: address local Qodo review of the
  invoice core".
- PR #18: local finding ids e05bd84b, 5c46af65, 02f63144, cfd6a5d6, e22d6256 appear in fix commits
  28b6752 and afce383 next to hosted ones. The local `.qodo/session-context.json` (git-ignored)
  carried the decisions, e.g. "[user] No accounts, no database: the draft lives in localStorage
  only."

`qodo review status <id>` keeps results for 1 hour, so these can no longer be read back.

## Human steps

1. Optional, to make this day DONE on code: run the same loop on the next small code ticket
   (`qodo review --ticket <issue URL>` with changes uncommitted) and record it here.
2. Post the reply below in Discussion #10.

## Discussion reply (paste into Discussion #10)

```markdown
## Task and review scope

Task or ticket: write the evidence files for challenge Days 1-10 (docs/evidence/day-01.md … day-10.md) with every link and quoted output verified, and steps that need me marked INCOMPLETE.
What my agent implemented: 8 evidence files at first review (day-08/09 came after), each with a status line, real command output, links, human steps and a Discussion reply.
Files or diff reviewed, including staged and unstaged changes: against origin/main 7352b61, nothing committed: day-01 to day-05 staged, day-06, day-07 and day-10 unstaged (intent-to-add); 67 KB. Context file with 4 decisions and what to check.

## Finding and response

Useful Qodo finding, or no findings: 8c3381ac "Day 10 counts two action-required findings where Day 3 counts three".
What the code or task requirements showed: the requirement was "every number verified". I had copied "2 action required" from the PR #14 description; Qodo's own stored review of that PR has 3 action-required findings. So the PR description itself was wrong, and the error had spread into two files.
What we fixed, or why we disagreed: fixed both files and noted that the PR body undercounts. Also fixed: Day 10 marked DONE although the human tax approval was stepped around (now PARTIAL), a test-output block trimmed without saying so, a missing day-09 file, a broken diff. Partly disagreed with "dates are in the future": local time was already 2026-12-02 while UTC was 2026-12-01; fixed by giving UTC everywhere.
Supporting code, test output or screenshot: review JSON (7 findings: 5 remediation recommended, 2 informational); the fixes are in the same files.

## Result

Checks run and results: docs only; prettier format check; every quoted command was re-run or re-read before quoting (vitest 32/32, pnpm oracle 15 documents / 0 problems on main).
Rerun result after fixes, if any: round 2 on the still-uncommitted files resolved all 7 findings and raised 1 new one (placeholders I had left for the rerun result), fixed; round 3: no findings, nothing open ("Nothing to comment").
Anything still unresolved: the code-ticket version of this loop (my earlier local reviews on code expired after 1 hour and cannot be shown).
```

## Update 2026-12-03

A local Qodo review on a **code** change (PR #70, `backend/deploy/aws-lambda.sh`), run before the change
was committed.

1. **Review of the PR #70 diff against main, done by 04:35 UTC:**
   `qodo review --target main --context-file ctx70.json --json` (the context file holds the deploy-script
   decisions):

   ```text
   ef62d8fe remediation_recommended/Correctness backend/deploy/aws-lambda.sh:109
   Deploys leave function settings drifted: update-function-configuration runs only when the merged
   environment changes, though it also sets role, layer, memory and timeout.
   ```

   Checked against the code: true, the update was gated on `if [ "$state" = changed ]`.

2. **Fix, still uncommitted.** The gate is gone: every run writes the full configuration with the
   revision ID from the second settings read. `docs/DEPLOYMENT.md` describes the new behaviour.
   - `bash -n backend/deploy/aws-lambda.sh` → OK.
   - Offline test with a stub AWS CLI (fake values only): 10/10 PASS, covering drift being corrected,
     the code upload guarded by revision 1, the configuration written with revision 2, a missing
     `DATABASE_URL` stopping before any write, and exporting `CLERK_SECRET_KEY` replacing `CLERK_JWT_KEY`.
     The same test on the old script fails the drift case.
3. **Re-review of the uncommitted change (script staged, docs unstaged), 04:43:31 → 04:44:30 UTC:**

   ```text
   Reviewing LSUDOKO/wright @ 9f5cff92a (origin/main) — 7986B of local changes
   finding_state: complete, introduced [], still_open [], resolved [ef62d8fe-…]
   review_agent_comment: Nothing to comment.
   ```

4. **Then committed and pushed:**
   [`9a344fb`](https://github.com/LSUDOKO/wright/commit/9a344fb1a950bbee1b17a1f75a7b408a8b282964),
   04:45:02 UTC. Qodo's PR review of `9a344fb` then completed with 0 open findings (see Day 7).
