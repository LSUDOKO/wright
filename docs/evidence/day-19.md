# Day 19: what is your factory learning?

**Status: INCOMPLETE (waived by the organiser).** Qodo Analytics was not opened. The organiser
edited the challenge post to say trial licences do not include Analytics (human step: confirm
whether this workspace is a trial; if Analytics is available after all, run the challenge):

> "the challenge was to explore analytics, which are available only to some licenses. trial
> license does not provide them. ... I consider all of your day 19 challenges COMPLETED, so don't
> worry about this affecting the grading of your projects"

Challenge text: Discussion #21 (`.cache/challenges/d21.md`).

## What can be said without Analytics (clearly not from the Analytics dashboard)

A manual count of one PR's hosted review session, read with
`qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/14 --json`
on 2026-12-01. This is one session, not a date-ranged Analytics sample, and it includes no
acceptance-rate data:

```
finding_count: 16  (review session 2257500, commit 9a5c32c, review_complete: true)
by category:      Correctness: 14, Reliability: 1, Testability: 1
by action level:  action_required: 3, remediation_recommended: 12, informational: 1
attribution_status: implemented for all 16
```

Question this suggests: "do our Correctness findings point to one gap?" Reading them: 8 of the 14
are located in the editor's pre-build check (`docProblems` in `src/ubl/check.ts`) and say it
accepts input the official rules later reject (dates, country codes, unit codes, schemes, due
date). Observed: one function was the common place. Suspected cause (not proven): the check list was written from
memory instead of from the rule bundle. A small, evidence-backed change to consider: in the
`validate-invoice` skill (Day 13), add "for every new editor input, add a fixture whose invalid
value the official validator rejects". Not applied here; it needs the maintainer's decision.

## Discussion reply

```markdown
## My question and scope

Repository (public link or redacted identifier): https://github.com/LSUDOKO/wright
One question: do the Correctness findings point to one gap in our factory?
Date range and when I captured the data: INCOMPLETE, Qodo Analytics not opened (the organiser's edit says trial licences do not include it)
Severity, category, finding type, and other filters (including any left at All): INCOMPLETE (no Analytics)
Findings and PR counts in this sample: not from Analytics: one review session (PR #14, commit 9a5c32c) read with the Qodo CLI: 16 findings, 1 PR
Relevant accepted, other acted-on, and pending counts (if available): not available without Analytics
Scope screenshot or redacted record: n/a

## What I inspected

Finding IDs or redacted excerpts and PR links: PR #14 findings 0617e9f8, b9b49c5c, f9b85cbf (all on src/ubl/check.ts)
Affected code and commit(s): src/ubl/check.ts at 1311ddd
Recorded outcomes and what the code and PR evidence show: all implemented with regression tests in src/ubl/build.test.ts
What supports my answer, and any counterexample: 8 of 14 Correctness findings are located in src/ubl/check.ts (docProblems); counterexamples: 878c435f/61999882 (VAT rate grouping in src/tax/breakdown.ts) are a different gap, and 86e60620 (BR-CO-25) cites a rule outside our 3.0.21 bundle
If I used CSV export: exported scope, exclusions, and any total mismatch: not used

## My decision

Outcome (change made / supported no change / blocked): blocked (no Analytics); a candidate change is noted, not applied
Why this evidence supports the decision (observed vs suspected cause): observed: the editor checks were the common place; suspected: they were written without a fixture per input
Updated check, skill, workflow step, or instruction (diff or link if applicable): none yet
Relevant case tested, actual command/action, expected vs observed result, and commit: none
Applicable tests, Qodo review, and existing gate results (or blockers): n/a
What remains unknown and the next evidence needed: findings across all PRs over a date range, with acceptance outcomes (needs Analytics)
Status (COMPLETE / INCOMPLETE) with reason: INCOMPLETE, Analytics not available to us; the organiser counts Day 19 as completed
If blocked: exact stopping point and missing access or data: opening Qodo Analytics in the portal; per the organiser, trial licences have no Analytics
```
