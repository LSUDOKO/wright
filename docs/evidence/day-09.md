# Day 9 — Set up quality gates

Challenge: Discussion #11. Evidence collected 2026-12-01 ~23:30-23:55 UTC (2026-12-02 local time).

**Status: DONE (2026-12-02).** The gate is saved where the factory reads it, applied to real PRs, and now includes the written Qodo severity mapping (below).

## Quality gate

Saved in [`docs/factory/quality-gate.md`](https://github.com/LSUDOKO/wright/blob/main/docs/factory/quality-gate.md)
(on `main` since caa888f). Gate 4 and the triage section:

> 4 | Qodo review clean | Local `qodo review` before the PR, then the Qodo PR review on the head
> commit, read via `qodo-review-resolver`: **no valid High/Medium findings left**. Low findings are
> listed in the PR for the maintainer.
>
> - **Valid High/Medium** → fix in the same PR, re-run checks and review.
> - **Valid Low** → fix if cheap, otherwise list in the PR and open a follow-up issue.
> - **Not valid** → dismiss in Qodo with a reason (`qodo pr-review-session dismiss`), quote the reason in the PR.
> - The coding agent gets at most **3 fix rounds** per PR. After that the PR gets `needs-human`.

Where the factory reads it: AGENTS.md ("A change is done when … the Qodo review on the current head
commit has no valid High/Medium findings (see `docs/factory/quality-gate.md`)"), and the agent
workflow prompt in PR #20 ("Read AGENTS.md and docs/factory/quality-gate.md first and follow them
exactly"). Note that the gate tells the agent to dismiss invalid findings; in practice the agent has
left dismissals to the human (HUMAN_TODO items 5-7). The text should say so.

Mapping used in this run (agent's working assumption, **needs the human's confirmation**):
`action_required` and `remediation_recommended` = must fix when valid (High/Medium);
`informational` = Low (fix if cheap, otherwise report). Qodo's categories (Correctness, Security,
Reliability, …) are not the Bug / Rule violation / Requirement gap types the challenge names; a
finding that cites a rule (e.g. 5c53685e citing rule 5060872) is the closest to a "Rule violation".

## Gate applied: three cases

### 1. PR #14 (merged) — gate met, except the human tax gate

`qodo read pr-review-session findings` for PR [#14](https://github.com/LSUDOKO/wright/pull/14):
session `completed`, `commit_sha` 9a5c32c… = the merged head; 16 findings
(3 action_required, 12 remediation_recommended, 1 informational), all `implemented`. CI run
[46763331738](https://github.com/LSUDOKO/wright/actions/runs/46763331738) on 9a5c32c: success. One
disputed finding with evidence (86e60620, BR-CO-25 not in the pinned bundle). The Low one (f40b7239
blank unit code) was cheap and fixed. Gate 6 (`tax-approved` by a human) was stepped around: the
agent added the label under a one-time pre-authorisation (see day-10.md).

### 2. PR #18 (open) — gate not met

Session `completed` on afce383 = current head; 15 findings, 14 implemented, **d7fe8bb3
(remediation_recommended) pending**. It conflicts with an earlier finding (aedc2a16) and the ticket
wording, so it needs the human (day-07.md). Under the mapping above, the PR is **not done**.

### 3. Day 8 local loop on uncommitted changes (Reviewer)

Task: the evidence files themselves; reviewer: Qodo local review on staged + unstaged changes, with
the requirements and decisions as context (day-08.md).

| Finding  | Original level / category                 | Decision                                                  |
| -------- | ----------------------------------------- | --------------------------------------------------------- |
| 7ece1c08 | remediation_recommended / Correctness     | valid → fixed (Day 10 status)                             |
| 8c3381ac | remediation_recommended / Correctness     | valid → fixed (3, not 2, action-required findings on #14) |
| 2d147506 | remediation_recommended / Observability   | valid → fixed (trimmed output now labelled)               |
| 6baccbee | remediation_recommended / Correctness     | partly disputed (UTC vs local date) → fixed by giving UTC |
| c9cbe385 | remediation_recommended / Maintainability | valid → fixed (this file)                                 |
| 831617dc | informational / Correctness               | Low, cheap → fixed; reported here                         |
| 36ee1785 | informational / Maintainability           | Low, cheap → fixed; reported here                         |

Rerun (round 2, still uncommitted): all 7 resolved, 1 new (26c8cbc4, remediation_recommended: unfilled rerun placeholders) → fixed. Round 3: 26c8cbc4 resolved, nothing introduced, nothing open: **gate met** (day-08.md).

## Human steps

1. Decide the severity mapping and add it to `docs/factory/quality-gate.md` (and say who dismisses
   findings: today only the human does).
2. Decide d7fe8bb3 on PR #18 (day-07.md).
3. Post the reply below in Discussion #11.

## Discussion reply (paste into Discussion #11)

```markdown
## Quality gate

Gate I saved, including finding types and severity threshold: every valid High or Medium Qodo finding is fixed and re-verified before a task is done; valid Low findings are fixed if cheap, otherwise listed in the PR for me; invalid findings are dismissed by me with a reason; at most 3 fix rounds, then the PR gets `needs-human`. The PR review must cover the current head commit. Working mapping (still to confirm): Qodo "action required" and "remediation recommended" = High/Medium, "informational" = Low.
Instruction file or workflow where my factory reads it: docs/factory/quality-gate.md, referenced from AGENTS.md ("A change is done when…") and from the agent workflow prompt (.github/workflows/agent.yml in PR #20).
Task or PR link and reviewed scope: (a) https://github.com/LSUDOKO/wright/pull/14, full PR, review on head 9a5c32c; (b) https://github.com/LSUDOKO/wright/pull/18, review on head afce383; (c) a local docs task (evidence files), uncommitted staged + unstaged changes.
Reviewer on uncommitted code or Review Resolver on a PR: both — Review Resolver findings for #14 and #18, Qodo local review for (c).

## Findings and decisions

Findings that met the fix threshold, with original types and severity labels: #14: 3 action required (BR-61 credit note without IBAN — Correctness; distinct VAT rates merged — Correctness; missing oracle fixture — Testability, cites my AGENTS.md rule) and 12 remediation recommended; (c): 5 remediation recommended (Correctness, Observability, Maintainability).
What the code and requirements showed: all #14 findings were real except one; in (c) the most important one showed I had copied a wrong number from a PR description instead of Qodo's record.
Fixes and supporting code or test evidence: #14 fix commits acf16f8, 690d922, 9a5c32c with regression tests; `pnpm oracle` 15 documents / 0 problems; vitest 32/32. (c): fixed in the same files, review rerun.
Disputed findings and supporting evidence: #14 86e60620 (BR-CO-25): not in the Peppol BIS 3.0.21 rule bundle we pin, checked in both XSLTs; (c) 6baccbee partly: local date vs UTC.
Low findings flagged for my attention, including unchanged Low Rule violations: #14 f40b7239 (informational, fixed); (c) 831617dc and 36ee1785 (informational, fixed). No Low rule violations left unchanged.
Unclear types or priorities needing my decision, if any: the mapping of Qodo's levels to High/Medium/Low; PR #18 d7fe8bb3 (remediation recommended) conflicts with an earlier finding and the ticket wording.

## Result

Checks run and results: #14 CI green on the merged head (lint, types, tests, build, e2e, KoSIT oracle agreement); #18 CI green on afce383; (c) prettier.
Latest completed review result, after fixes if any: #14: complete on 9a5c32c, 16/16 implemented. #18: complete on afce383, 14/15, d7fe8bb3 pending. (c): round 2 resolved all 7 and raised 1 new (placeholders), fixed; round 3: no findings open.
For a PR, the reviewed commit and current PR head: #14 9a5c32c = 9a5c32c (merged); #18 afce383 = afce383.
Remaining findings at or above the threshold, blockers, or incomplete verification: #18 d7fe8bb3. #14's human tax approval was given by the agent under a one-time pre-authorisation; my review of that code is still pending.
Did the task meet my quality gate? Why or why not? #14: yes for findings and checks, no for the human tax gate. #18: not yet (one Medium-level finding open, needs my decision). (c): yes — after 3 review rounds on the uncommitted changes, every finding was fixed or explained and the last round found nothing; the two Low ones were fixed and are reported here.
```

## Update 2026-12-02: severity mapping written down

`docs/factory/quality-gate.md` now has a "Severity mapping" table: Qodo `action_required` = High and `remediation_recommended` = Medium both block merge until fixed or dismissed with a reason; `informational` = Low does not block and is listed in the PR. The merge helper used in this session (a local script, not committed to the repo) applied the same rule: it held on any open `action_required` or `remediation_recommended` finding.
