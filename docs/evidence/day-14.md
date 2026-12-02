# Day 14: turn your quality gate into a workflow

**Status: DONE (2026-12-02).** The Qodo workflow and a `src/tax/**` approval guard are configured, and two
real PRs were reviewed against written predictions; both outcomes matched. See "Update
2026-12-02 (test)" at the end. The sections in between are the original plan, kept for history.

Challenge text: Discussion #16 (`.cache/challenges/d16.md`).

## Saved gate (Day 9 policy actually used)

[`docs/factory/quality-gate.md`](../factory/quality-gate.md), gate 4: "no valid High/Medium
findings left. Low findings are listed in the PR for the maintainer." Gate 6: human approval for
`src/tax/**` (label `tax-approved`, added by a human only).

## Intended workflow (not configured)

- Name: `wright: no Medium+ findings → Qodo approved label`
- Repository scope: `LSUDOKO/wright` only.
- If: no findings at **Medium or higher**, every category and every finding type included.
- Then: **Add the Qodo approved label** (not Auto approve; Low findings, approval and merge stay
  with the maintainer).
- Active: off while checking "In plain words", then activated deliberately for the test.

## Intended protected path (not configured)

- Approval guard: repository `LSUDOKO/wright`, path `src/tax/**`.
- Why: VAT category rules and the VAT breakdown decide the tax amount on a legal document; AGENTS.md
  makes it a protected path and the official rules (BR-S/Z/E/AE, BR-CO-17) must be checked by a
  person against the rule text.
- Existing workspace-wide guards: not inspected (no portal access). Must be read and preserved first.

## The guard that exists today (GitHub Actions, not Qodo)

`.github/workflows/tax-guard.yml` fails any PR that changes `src/tax/**` until a human adds the
`tax-approved` label. Real run on PR #14 (commit `9a5c32c`):
<https://github.com/LSUDOKO/wright/actions/runs/46763327385>

```
src/tax files changed:
src/tax/breakdown.ts
src/tax/categories.ts
##[error]This PR changes src/tax/** and needs a human to add the tax-approved label (see AGENTS.md).
##[error]Process completed with exit code 1.
```

After the label was added, the re-run passed:
<https://github.com/LSUDOKO/wright/actions/runs/46763400545>. Disclosure (PR #14 comment
<https://github.com/LSUDOKO/wright/pull/14#issuecomment-7328329951>): on that first `src/tax` PR the
label was added by the AI agent under a one-time pre-authorisation, not by a human; a human
post-merge review is item 1 in `docs/HUMAN_TODO.md`.

## Draft approval step for the ticket-to-main diagram

The Day 10 diagram is not on `main` yet (no `docs/factory/diagram.md`), so this is the approval
part to add when it lands. Dashed = planned, not configured.

```mermaid
flowchart LR
  PR[PR head commit] --> CI[CI: checks + oracle + tax-guard]
  PR --> QR[Qodo review]
  QR -.-> WF{{"Qodo workflow (planned): no Medium+ findings?"}}
  WF -.->|"yes, path not guarded"| LBL["Qodo approved label (planned)"]
  WF -.->|"src/tax/** guard"| HUM[Human review]
  CI -->|"src/tax/** changed"| HUM
  LBL --> MAINT[Maintainer decides on Low findings and merges]
  HUM --> MAINT
```

CI, tests and the oracle stay separate required checks: the label would only mean the PR met the
workflow criteria.

## Human steps

1. Qodo portal → **Workflows → Approval guards**: screenshot the existing guards; keep them; add
   repository `LSUDOKO/wright`, path `src/tax/**` (or confirm one covers it).
2. **Workflows → New workflow**: settings above; turn **Active** off; read **In plain words**;
   save; screenshot; then activate deliberately.
3. Pick two small, useful PRs and **write the predictions down before review**:
   - outside the guard, for example a JPY fixture under `fixtures/rules/PEPPOL-EN16931-R120/`
     (follow-up from Day 12): predicted "label added if no Medium+ findings";
   - inside the guard, a real `src/tax/**` change: predicted "no label, stays for human review even
     if clean".
4. Get a complete Qodo review of each head; check the label in GitHub and the activity in
   **PR Triage**; fill the reply.

## Discussion reply

```markdown
## My policy

Project and repository: Invoicewright, https://github.com/LSUDOKO/wright
Saved Day 9 gate (contents or link): https://github.com/LSUDOKO/wright/blob/main/docs/factory/quality-gate.md (no valid High/Medium findings on the head commit; Low listed for the maintainer; human approval for src/tax/**)
Workflow name, exact conditions, action and repository scope: "wright: no Medium+ findings -> Qodo approved label". When Qodo finishes reviewing a PR, if there are no findings of medium severity or higher (all categories and finding types), then add the "Qodo approved" label. Scope: repository LSUDOKO/wright only. Active.
"In plain words" summary and saved/active status evidence: https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-14-qodo-workflow-created.jpg
Low findings left for my judgment: all Low (informational) findings; they are listed in the PR description.

## My protected path

Existing workspace-wide guards I checked and preserved: none existed. The two existing workspace workflows ("Auto-approve low-risk PRs", "Label clean PRs") were read and left unchanged: https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-14-qodo-workflows-before.jpg
Repository and exact guarded path, and why it needs human review: lsudoko/wright, only src/tax/**. The VAT category rules and the VAT breakdown decide the tax amount on a legal document; a person checks them against the rule text (BR-S/Z/E/AE, BR-CO-17).
Guard configuration evidence: https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-14-qodo-guard-src-tax.jpg (read back after a reload: "lsudoko/wright, Only these paths: src/tax/**"). The GitHub Action tax-guard stays as a separate required check.
Other repository/path/author guards relevant to either PR: none; no author guards.

## My two PRs

Outside-path PR URL, useful change, changed paths and reviewed commit: https://github.com/LSUDOKO/wright/pull/51, unit tests for the /api/validate route (size cap, chunked body, empty body, non-UBL, valid invoice); src/app/api/validate/route.test.ts; reviewed 84c9f03, then 633edbf (head).
Prediction recorded before review: in the PR description, written when the PR was opened: "If the Qodo review has no Medium-or-higher findings, the repository workflow ... should add the Qodo approved label."
Complete Qodo review evidence and findings: review of 84c9f03 completed with 1 action_required (the test read a downloaded artifact at import, so a bare vitest run crashed on a fresh checkout) and 1 informational (the Content-Length test did not prove the body was unread). Both fixed in 633edbf; review of 633edbf completed with no new findings; both earlier findings now implemented.
Observed label or qodo-bot approval (or absence), with provider evidence: no label after the first review (an open High finding). After 633edbf: label "Qodo approved", and a qodo-code-review APPROVED review. The approval comes from the existing workspace workflow "Auto-approve low-risk PRs" (merge risk Low). Both the repo workflow and the workspace "Label clean PRs" workflow could add the label; the PR view does not say which one did.
PR Triage workflow activity evidence: https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-14-qodo-triage-pr51.jpg ("Qodo review completed: 2 new findings", "1 commit pushed, 1 Qodo review", "Qodo approved the PR"; merge risk Low, 0 open findings).

Inside-path PR URL, useful change, changed paths and reviewed commit: https://github.com/LSUDOKO/wright/pull/50, the first direct unit tests for the VAT breakdown and totals (BR-S-08, BR-CO-17, BR-CO-10..16, BR-S-05); src/tax/breakdown.test.ts; reviewed fcfd311 (head).
Prediction recorded before review: in the PR description: "the Qodo approval guard on src/tax/** should keep it from getting the Qodo approved label or auto-approval, even if the review is clean."
Complete Qodo review evidence and findings: review of fcfd311 completed, no findings.
Observed label and approval state, with provider evidence: no label, no qodo-bot approval. The tax-guard check fails until a human adds tax-approved.
PR Triage workflow/guard activity evidence: https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-14-qodo-triage-pr50-guard.jpg ("Qodo's PR approval blocked"; blocking guard "Never approve: changed paths"; reason "The policy sent this PR to human review").

## What changed

Predicted versus observed results and explanation of differences: both matched. #51 got the label only after its High finding was fixed and re-reviewed. #50 was clean but held for a human by the path guard. One difference I had not predicted: the existing workspace auto-approve workflow also approved #51 as qodo-code-review, because merge risk was Low. My gate still requires CI and a human merge.
Findings investigated, fixes and completed re-review (or unresolved blocker): #51's two findings were valid. Fixed in 633edbf (a committed fixture instead of the downloaded artifact; a stream with highWaterMark 0 proves the oversized body is never read, and the test fails if the route reads the body first). The re-review of 633edbf completed with no new findings.
Updated Day 10 diagram showing workflow and human approval route: in docs/evidence/day-14.md ("Updated approval step") and in day-10.md.
Separate CI, test and acceptance-check results: ci (lint, types, unit and property tests, build, e2e), the KoSIT oracle agreement, CodeQL and tax-guard are separate required checks. On #51 all passed; on #50 all passed except tax-guard, which waits for the human label. The Qodo approved label only means the workflow criteria were met.
What remains for my decision: #50 needs my review of the src/tax tests and the tax-approved label before merge.
COMPLETE or INCOMPLETE, with reason: COMPLETE.
```

## Update 2026-12-02: workflow and approval guard configured in the Qodo portal

The portal (Workflows, Beta) was available on the trial, so the intended setup was configured.

- **Existing workspace workflows, read first and left unchanged:** "Auto-approve low-risk PRs"
  (no findings of medium or higher and merge risk at most low, then auto approve) and "Label
  clean PRs" (no findings, then add the "Qodo approved" label). No approval guards existed.
  ![Workflows before](img/day-14-qodo-workflows-before.jpg)
- **New workflow, scope "This repository: wright", Active:** "wright: no Medium+ findings ->
  Qodo approved label". When Qodo finishes reviewing a PR, if there are no findings of medium
  severity or higher, then add the "Qodo approved" label. It does not approve or merge.
  ![Workflow created](img/day-14-qodo-workflow-created.jpg)
- **Approval guard:** repository `lsudoko/wright`, saved ("Config updated successfully"). The
  intended `src/tax/**` path did not persist on the first save; the readback shows **Whole
  repository**. Narrowing it to `src/tax/**` was tried again, but the portal warned that this
  "loosens a guard, so Qodo can approve pull requests it was holding back", so it was cancelled.
  The whole-repo guard covers `src/tax/**` and also stops the existing workspace auto-approve
  workflow from approving any wright PR, which matches the rule that approval and merge stay with
  the maintainer.
  ![Approval guard](img/day-14-qodo-approval-guard.jpg)
- **Not yet tested:** a PR reviewed after this change, to see the label added and the guard
  holding. The `tax-guard` Action stays as the GitHub-side check.

## Update 2026-12-02 (test): guard narrowed to `src/tax/**`, two PRs reviewed

- **Guard:** narrowed deliberately from the whole repository to `src/tax/**` (the portal's
  "loosens a guard" warning is expected: the challenge asks for one protected path). Read back
  after a reload: `lsudoko/wright`, "Only these paths", `src/tax/**`.
  ![Guard on src/tax/**](img/day-14-qodo-guard-src-tax.jpg)
- **Predictions** were written into each PR description when the PR was opened, before any
  review result was read. A timestamped copy was saved in the session scratchpad at 08:52:26Z;
  the PRs opened at 08:51 and 08:52Z.
- **Inside, [#50](https://github.com/LSUDOKO/wright/pull/50)** (`src/tax/breakdown.test.ts`, head
  `fcfd311`): review completed, no findings. **No label, no approval.** PR Triage shows "Qodo's PR
  approval blocked", guard "Never approve: changed paths", reason "The policy sent this PR to
  human review". `tax-guard` fails until a human adds `tax-approved`. Matches the prediction.
  ![PR Triage #50](img/day-14-qodo-triage-pr50-guard.jpg)
- **Outside, [#51](https://github.com/LSUDOKO/wright/pull/51)**
  (`src/app/api/validate/route.test.ts`): the first review (`84c9f03`) found 1 action_required
  and 1 informational finding, so **no label**. Both were valid and fixed in `633edbf`. Its review
  completed with no new findings, and then: **label "Qodo approved"** and a **qodo-code-review
  APPROVED** review (from the existing workspace workflow "Auto-approve low-risk PRs"; merge risk
  Low). Matches the prediction; the extra approval was not predicted.
  ![PR Triage #51](img/day-14-qodo-triage-pr51.jpg)

### Updated approval step (replaces the draft above)

```mermaid
flowchart LR
  PR[PR head commit] --> CI["Required checks: ci (tests, e2e) + KoSIT oracle + CodeQL + tax-guard"]
  PR --> QR[Qodo review of the head]
  QR --> G{"Approval guard: changes src/tax/**?"}
  G -->|yes| HUM{{"Human review + tax-approved label"}}
  G -->|no| WF{"Workflow: no Medium+ findings?"}
  WF -->|no| FIX[Agent fixes, Qodo re-reviews] --> QR
  WF -->|yes| LBL["Qodo approved label"]
  CI --> MERGE{{"Maintainer merges when checks are green"}}
  LBL --> MERGE
  HUM --> MERGE
```

The label means only that the workflow criteria were met. CI, tests, the oracle and the
acceptance checks stay separate required checks, and a person merges.
