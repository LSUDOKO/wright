# Day 7 — Close the feedback loop

Challenge: Discussion #9. Evidence collected 2026-12-01 ~23:25 UTC (2026-12-02 local time).

**Status: DONE (2026-12-03, see the update at the end).** Earlier status, kept for the record: PARTIAL. Real findings on an open PR were retrieved, checked against the code and fixed
in two rounds, and the latest Qodo review covers the current head. Open: one finding needs a
product decision from the human, and it cannot be verified from the stored records that the fixes
were driven through the Review Resolver **skill** itself (the findings were read with the same
managed tool the skill uses: `qodo read pr-review-session findings`).

## PR

[#18](https://github.com/LSUDOKO/wright/pull/18) "feat: invoice editor with live totals, XML and PDF
download" (ticket [#17](https://github.com/LSUDOKO/wright/issues/17)), open. Head `afce383`.

## Findings and decisions

`qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/18 --json`
(read 2026-12-01 ~23:25 UTC; session `completed`, `commit_sha` afce383e…, 15 findings). Projected:

```
c0f60a94 [action_required/Reliability]        implemented src/app/new/draft-store.ts:14 | Other tabs can erase unsaved draft edits
a1e9adfb [action_required/Correctness]        implemented src/app/new/editor.tsx:76     | Edits can show an outdated rule verdict
e6a22457 [action_required/Correctness]        implemented src/app/new/editor.tsx:429    | Invoices retain the sample registration
d7fe8bb3 [remediation_recommended/Correctness] pending    src/app/new/draft-store.ts:73 | Draft can be kept outside localStorage
e391e298 [remediation_recommended/Correctness] implemented src/app/new/draft-store.ts:13 | Clearing storage leaves other tabs stale
e7bf8ead [remediation_recommended/Correctness] implemented src/pdf/render.ts:138          | Wrapped items detach from their amounts
... 9 more remediation_recommended, all implemented
```

Round 1, commit `28b6752` "fix: address Qodo review on the invoice editor": a1e9adfb (verdict tied to
the exact XML), e6a22457 (registration field exposed), e9a3b4ca/ac4fa19f (credit reference cleared),
59ac64a0 (due date only when payable > 0, BR-CO-25), aedc2a16 (blocked storage falls back to memory),
92c027ff, 3ff3ce0a, e860877f, 4a337815, dd317763.

Round 2, commit `afce383` "fix: keep unsaved drafts across tab events and PDF rows together":
c0f60a94, e391e298, e7bf8ead (+ local finding e22d6256).

Requirements context: `.qodo/session-context.json` (local, git-ignored) gave the reviewer the
decisions, e.g. "[user] No accounts, no database: the draft lives in localStorage only." and
"[agent] The editor never computes money itself; totals come from src/tax/breakdown.ts."

### Finding left unchanged: d7fe8bb3

Qodo: "`saveDraft` keeps the draft in the module variable `memory` whenever `localStorage` throws …
the editor stores it outside localStorage as the rule forbids." (cites ticket #17).

What the code shows (`src/app/new/draft-store.ts` on afce383, lines 77-84): the in-memory fallback is
deliberate, with the comment "Storage blocked or full: keep editing in memory; the draft is lost on
reload." It was **added to fix another Qodo finding**, aedc2a16 "Blocked storage prevents invoice
editing". The two findings conflict: ticket #17 says "Draft kept in localStorage only"; without the
fallback, users with blocked storage cannot edit at all. Nothing leaves the browser either way. This
is a product decision, not a bug → left for the human.

### Other unresolved items on older PRs (for completeness)

PR [#2](https://github.com/LSUDOKO/wright/pull/2) (merged) still has 5 `pending` findings in Qodo:
350899b7, 632aa3f9, 04fac1b2, e9050c10 (kept on purpose, awaiting human dismissal;
`docs/HUMAN_TODO.md` items 6-7 give the reasons for 04fac1b2, 350899b7 and 632aa3f9; e9050c10 has
no HUMAN_TODO entry, but the PR #2 body groups it with 04fac1b2 as the same "aggregate `ci` cannot
`needs:` `tax-guard`" point) and 0ae59afe (informational). **Mismatch:** the PR #2 body says 0ae59afe "is
fixed", but Qodo still shows it as pending; and HUMAN_TODO item 5 says 0272d724 was kept on purpose,
but Qodo shows it as `implemented`. The human should check both.

## Result

Checks on head afce383 (`gh pr checks 18`, 2026-12-01 ~23:25 UTC): `ci`, `lint, types, tests, build,
e2e`, `validator oracle (KoSIT) agreement`, `tax-guard`, `CodeQL`, `analyze (javascript-typescript)`:
pass. The latest Qodo review covers afce383, the current head. Not re-run by this agent: the e2e
suite on that branch (CI ran it).

## Human steps

1. Decide d7fe8bb3: keep the memory fallback (dismiss in Qodo with the reason above and update the
   ticket wording "localStorage only, or memory when storage is blocked") or remove it (and accept
   that blocked-storage users cannot edit). Then
   `qodo pr-review-session dismiss` / mark it implemented accordingly — the agent must not do this.
2. Decide the PR #2 pending findings (HUMAN_TODO items 5-7) and the two mismatches above.
3. Post the reply below in Discussion #9.

## Discussion reply (paste into Discussion #9)

```markdown
## PR

PR link and reviewed commit: https://github.com/LSUDOKO/wright/pull/18 — latest completed Qodo review covers afce383 (the current head)

## Findings and decisions

Findings I investigated: all 15 on the PR (3 action required, 12 remediation recommended), retrieved with Qodo's PR review findings tool.
What the code showed: real bugs — a verdict could belong to older XML after an edit (a1e9adfb); another tab's storage event could erase unsaved edits (c0f60a94); the sample's company registration number shipped hidden in user invoices (e6a22457); PDF rows could split a long item name from its amount (e7bf8ead).
Findings I chose to fix: 14 of 15, in two rounds (commits 28b6752 and afce383).
Findings left unchanged and why: d7fe8bb3 "draft can be kept outside localStorage". The in-memory fallback was added to fix another Qodo finding (aedc2a16, blocked storage made the editor unusable). The two findings conflict with the ticket wording "localStorage only"; that is my product decision, so it is left open.

## Result

Changes made: verdict tied to the exact XML checked; storage events never overwrite edits that storage could not hold; registration number editable; credit reference cleared for invoices; due date only when an amount is due (BR-CO-25); PDF wrapping and repeated table header.
Checks run and their results: CI on afce383 — lint, types, unit, build, e2e, KoSIT oracle agreement, tax-guard, CodeQL: all pass.
Latest Qodo review and commit it covers: completed on afce383, 14 implemented, 1 pending (d7fe8bb3).
Anything still unresolved or needing my decision: d7fe8bb3 (memory fallback vs "localStorage only").
```

## Update, 2026-12-02

PR #18 merged as `ea1746d` after the hosted review on `9aa583e`. d7fe8bb3 is still `pending` in
Qodo: no dismissal was recorded, because that write needs the author's decision.

## Update 2026-12-03

Loop closed on PR [#70](https://github.com/LSUDOKO/wright/pull/70) (`fix/lambda-deploy-merge-env`), driven with the
`qodo-review-resolver` skill (v1.4.11, Qodo CLI 2.9.1).

1. **Read the review, 04:11 UTC.** The skill's preflight ran (`qodo --version` → 2.9.1, `qodo read whoami`).
   The PR head was `c0a9063` both on GitHub and locally. Then
   `qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/70 --json`:

   ```text
   review_session: run 2279319, completed, commit_sha c0a9063445f8…, review_complete true
   e15878a2 action_required/Reliability          implemented  Failed settings reads can appear successful
   ad0551a8 action_required/Security             implemented  Clerk key switches keep using the old key
   a15d03b4 remediation_recommended/Correctness  implemented  Deploys fail when both Clerk keys are set
   e7df0feb remediation_recommended/Maintainab.  implemented  The deploy guide promises a missing guard
   4a9ffe86 remediation_recommended/Correctness  implemented  Stale runtime settings survive redeploys
   1bb1d0b8 remediation_recommended/Reliability  implemented  Overlapping deploys erase rotated settings
   ```

   All 6 had been fixed in three rounds on 2026-12-02 (`f20bfbb`, `e660333`, `c0a9063`); none was open.

2. **A new finding from the local review (Day 8), fixed and pushed:** `ef62d8fe` "Deploys leave function
   settings drifted", fixed in
   [`9a344fb`](https://github.com/LSUDOKO/wright/commit/9a344fb1a950bbee1b17a1f75a7b408a8b282964), pushed
   04:45:02 UTC as `c0a9063..9a344fb` (no force).
3. **Qodo re-reviewed the new head, 04:45:52 → 04:47:33 UTC:**

   ```text
   review_session: run 2282759, completed, commit_sha 9a344fb1a950…, review_complete true
   6 findings, all implemented; 0 open; 0 new
   ```

   Qodo's PR comments:
   [#issuecomment-7359831461](https://github.com/LSUDOKO/wright/pull/70#issuecomment-7359831461),
   [#issuecomment-7359874627](https://github.com/LSUDOKO/wright/pull/70#issuecomment-7359874627).

4. **CI on `9a344fb`:** ci, lint/types/tests/build/e2e, Go API (vet, tests against Postgres), KoSIT oracle,
   CodeQL and GitGuardian pass.

No finding was dismissed or marked implemented by hand: Qodo's own re-review set every status. PR #70 is
not merged; it waits for the human.
