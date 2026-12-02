# Day 14: turn your quality gate into a workflow

**Status: PARTIAL (updated 2026-12-02, see the end of this file).** Originally: Qodo Workflows and Approval guards need Qodo portal admin access, which
the agent does not have and the challenge says is unconfirmed for trial participants. Nothing
below claims a workflow was configured or tested. What exists today is a **repository-level**
guard in GitHub Actions (`tax-guard`), which is not a Qodo approval guard; it is shown only as the
existing human-approval route the Qodo workflow should match.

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
Workflow name, exact conditions, action and repository scope: intended, not configured: "wright: no Medium+ findings → Qodo approved label"; If no findings at Medium or higher, all categories and finding types; Then Add the Qodo approved label; scope LSUDOKO/wright.
“In plain words” summary and saved/active status evidence: INCOMPLETE, no portal access.
Low findings left for my judgment: all Low findings (listed in the PR description per the gate).

## My protected path

Existing workspace-wide guards I checked and preserved: INCOMPLETE, not inspected.
Repository and exact guarded path, and why it needs human review: LSUDOKO/wright, src/tax/** (VAT category rules and VAT breakdown; a wrong rate or category is a wrong tax amount on a legal document).
Guard configuration evidence: INCOMPLETE in Qodo. Existing GitHub Actions guard tax-guard fails PRs touching src/tax/** without the tax-approved label: https://github.com/LSUDOKO/wright/actions/runs/46763327385
Other repository/path/author guards relevant to either PR: INCOMPLETE

## My two PRs

Outside-path PR URL, useful change, changed paths and reviewed commit: INCOMPLETE
Prediction recorded before review: INCOMPLETE
Complete Qodo review evidence and findings: INCOMPLETE
Observed label or qodo-bot approval (or absence), with provider evidence: INCOMPLETE
PR Triage workflow activity evidence: INCOMPLETE

Inside-path PR URL, useful change, changed paths and reviewed commit: INCOMPLETE
Prediction recorded before review: INCOMPLETE
Complete Qodo review evidence and findings: INCOMPLETE
Observed label and approval state, with provider evidence: INCOMPLETE
PR Triage workflow/guard activity evidence: INCOMPLETE

## What changed

Predicted versus observed results and explanation of differences: INCOMPLETE
Findings investigated, fixes and completed re-review (or unresolved blocker): INCOMPLETE
Updated Day 10 diagram showing workflow and human approval route: draft approval step in docs/evidence/day-14.md (planned parts dashed); the Day 10 diagram itself is not on main yet.
Separate CI, test and acceptance-check results: CI (checks + KoSIT oracle) and tax-guard stay separate required checks on main.
What remains for my decision: whether to grant myself portal admin and run the two PRs.
COMPLETE or INCOMPLETE, with reason: INCOMPLETE, Qodo Workflows and Approval guards were not configured (no portal admin access confirmed).
If access was unavailable, intended policy and access blocker (not configured/tested): intended policy above; blocker: Qodo portal Workflows need admin rights.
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
