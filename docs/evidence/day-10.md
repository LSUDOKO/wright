# Day 10 — Factory with verification

Challenge: Discussion #12. Diagram written 2026-12-01 ~23:30 UTC (2026-12-02 local time) from AGENTS.md,
`docs/factory/quality-gate.md`, the workflows on `main` and `feat/factory-automation`, and checked
against one real ticket (#10 → PR #14).

**Status: PARTIAL (re-traced 2026-12-03 on a second ticket).** The first trace (#10 → PR #14, below)
stepped around the human tax gate. The second trace, #36 → PR #37 (update at the end), passed gates
A, C and D with no human gate stepped around, and gate E did not apply. It is still PARTIAL for one
reason: gate B, the local Qodo review before the PR, was **not run** on #37 (the agent session lacked
the approval to run the CLI, as its PR says). Codebase Wisdom and the label trigger were not used on
either ticket.

## Diagram

Legend: solid = used on ticket #10; `PLANNED` = exists on paper or in an unmerged PR, not yet used;
hexagons = a human decides.

```mermaid
flowchart TD
  T[Ticket: GitHub issue<br/>goal + acceptance criteria with rule IDs] --> W
  W["Codebase Wisdom investigation (PLANNED for every ticket)<br/>reuse, affected code, assumptions"] --> G0{{"Human: ticket ready?<br/>adds ready-for-agent (PLANNED trigger)"}}
  G0 -->|no| T
  G0 -->|yes| I[Agent implements on one branch<br/>TDD, AGENTS.md rules 1-5]
  I --> L["Gate A - local checks<br/>format, lint, typecheck, unit + property tests,<br/>pnpm oracle if XML changed"]
  L -->|fail| I
  L -->|pass| R["Gate B - Qodo local review of staged + unstaged changes<br/>--ticket issue URL, session context (decisions)"]
  R -->|valid High/Medium| F1[Fix + re-run Gate A] --> R
  R -->|disputed| D1{{"Human: evidence for disagreement<br/>(e.g. rule not in the pinned bundle)"}}
  D1 --> P
  R -->|clean, Low listed| P["Commit, push, open PR<br/>Closes #N, AC + rule text, real output"]
  P --> C["Gate C - CI required checks on head<br/>ci = lint/types/tests/build/e2e + KoSIT oracle agreement<br/>CodeQL, tax-guard"]
  C -->|fail| I
  P --> Q["Gate D - Qodo PR review, read with Review Resolver<br/>no valid High/Medium left on the CURRENT head"]
  Q -->|valid findings| F2[Fix on same branch] --> C
  F2 --> Q
  Q -->|not valid| D2{{"Human: dismiss with reason<br/>(agent never dismisses)"}}
  F2 -->|more than 3 fix rounds| S{{"Stop: label needs-human"}}
  C --> M
  Q -->|clean on head| M
  D2 --> M{"All gates green on the same head?"}
  M -->|src/tax changed| H{{"Gate E - human adds tax-approved<br/>tax-guard: label actor must be admin"}}
  H --> A
  M -->|no tax change| A{{"Human: approve + merge to main"}}
  A --> MAIN[(main)]
```

## The gates

| Gate | What must pass                                                                 | Evidence the agent uses                                       | On failure                                                    |
| ---- | ------------------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------- |
| A    | format, lint, typecheck, unit + property tests; `pnpm oracle` when XML changes | real command output                                           | back to implementation                                        |
| B    | Qodo local review: no valid High/Medium; Low listed                            | `qodo review --ticket <issue>` + `.qodo/session-context.json` | fix and re-review; disagreement → human with evidence         |
| C    | required checks `ci` and `tax-guard` on the head commit; CodeQL                | GitHub checks on the head SHA                                 | back to implementation                                        |
| D    | Qodo PR review complete on the **current head**, no valid High/Medium open     | `qodo read pr-review-session findings` (`commit_sha` = head)  | fix (max 3 rounds) → `needs-human`; invalid → human dismisses |
| E    | `src/tax/**` changed → `tax-approved` added by a repository admin              | tax-guard reads the label event's actor and permission        | PR blocked                                                    |

Definition of done (carried over from Day 9, `docs/factory/quality-gate.md`): valid High and Medium
findings are fixed and re-verified; Low findings are listed in the PR for the human; a stalled loop
(more than 3 fix rounds) stops with `needs-human`.

## Trace: ticket #10 → PR #14 → main

| Step in the diagram            | What happened (verified)                                                                                                                                                                                                                                                                               | Mark                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| Ticket                         | [#10](https://github.com/LSUDOKO/wright/issues/10), AC are rule IDs with official rule text                                                                                                                                                                                                            | used                   |
| Codebase Wisdom                | not run for this ticket                                                                                                                                                                                                                                                                                | **PLANNED**            |
| ready-for-agent trigger        | not used: the agent was started in a session by the human; `agent.yml` is not on `main` yet (day-04.md)                                                                                                                                                                                                | **PLANNED**            |
| Implementation + Gate A        | 2a5f04d, 1311ddd; property test (60 random documents through both official rule sets)                                                                                                                                                                                                                  | used                   |
| Gate B (local review)          | local ops a38b5324 and ea062d86 (PR body), fix commit acf16f8 "address local Qodo review". Whether they covered staged + unstaged changes cannot be re-checked: results are kept 1 hour                                                                                                                | used, scope unverified |
| PR                             | [#14](https://github.com/LSUDOKO/wright/pull/14) with `Closes #10`, AC and rule text                                                                                                                                                                                                                   | used                   |
| Gate D (hosted review + fixes) | 16 findings (3 action required); fixes 690d922, 9a5c32c; Qodo session completed on 9a5c32c = merged head; all 16 `implemented`                                                                                                                                                                         | used                   |
| Disagreement with evidence     | 86e60620 (BR-CO-25): not in the Peppol 3.0.21 bundle, so the validator does not fail it; stated in the PR and commit 690d922                                                                                                                                                                           | used                   |
| Gate C                         | CI run [46763331738](https://github.com/LSUDOKO/wright/actions/runs/46763331738) on 9a5c32c: success                                                                                                                                                                                                   | used                   |
| Gate E (tax)                   | tax-guard **failed** on 9a5c32c (run 46763327385) until `tax-approved` was added at 22:47:21Z, then passed (run 46763400545). **The label was added by the AI agent**, acting with the admin's GitHub token, under a one-time pre-authorisation for the first `src/tax` PR; disclosed in a PR comment. | **stepped around**     |
| Merge                          | merged 2026-12-01T22:51:43Z as 69c5592                                                                                                                                                                                                                                                                 | reached main           |

## Gaps found and improvements

1. **tax-guard cannot tell the agent from the human** when the agent uses the admin's token: it checks
   that the label actor is an admin, and the agent _was_ the admin account. The gate held only
   because the agent disclosed it. Fix: run agents under their own identity (Claude GitHub App in
   `agent.yml`) and keep the human review of PR #14 (`docs/HUMAN_TODO.md` item 1).
2. **No Qodo loop in the automated agent** (`agent.yml` opens a PR and stops). Planned in the
   revised ticket #19 (day-06.md).
3. **Severity mapping is not written down.** The gate says High/Medium/Low; Qodo reports
   `action_required` / `remediation_recommended` / `informational`. Needs a human decision (day-09.md).
4. **"Closes" without `#`** on PRs #18 and #20 would break the agent's completion check (day-03.md).

## Human steps

1. Review PR #14's `src/tax` code after the fact (HUMAN_TODO item 1).
2. Decide the severity mapping (day-09.md).
3. Post the reply below in Discussion #12 (paste the Mermaid block as the diagram, or a rendered
   image of it).

## Discussion reply (paste into Discussion #12)

````markdown
## My factory

Diagram: (Mermaid; solid steps were used on the traced ticket, PLANNED ones are not yet)

```mermaid
flowchart TD
  T[Ticket: issue with AC + rule IDs] --> W["Codebase Wisdom (PLANNED)"] --> G0{{"Human: ready-for-agent (PLANNED trigger)"}}
  G0 --> I[Agent implements, TDD, AGENTS.md rules]
  I --> L["Gate A: format, lint, types, tests, pnpm oracle"]
  L -->|fail| I
  L --> R["Gate B: Qodo local review, staged + unstaged, --ticket + decisions"]
  R -->|valid High/Medium| I
  R -->|disputed| D1{{"Human: decide with evidence"}}
  R --> P["PR: Closes #N, AC, real output"]
  P --> C["Gate C: required checks ci + tax-guard, CodeQL"]
  P --> Q["Gate D: Qodo PR review on CURRENT head via Review Resolver"]
  C -->|fail| I
  Q -->|valid High/Medium| I
  Q -->|invalid| D2{{"Human dismisses with reason"}}
  I -->|more than 3 fix rounds| S{{"needs-human"}}
  C --> M{all green on same head}
  Q --> M
  Q --> WF{"Qodo workflow: no Medium+ findings?"} -->|yes| LBL["Qodo approved label"] --> M
  Q --> GD{"Qodo approval guard: src/tax/**?"} -->|yes| H
  M -->|src/tax changed| H{{"Gate E: admin adds tax-approved"}} --> A
  M --> A{{"Human approves + merges"}} --> MAIN[(main)]
```

## Verification

What my quality gates check and the evidence they require: A) format, lint, types, unit + property tests and the official-validator oracle (real command output); B) Qodo local review of staged + unstaged changes with the ticket URL and our decisions as context — no valid High/Medium left; C) required CI checks on the head commit (ci incl. KoSIT oracle agreement, tax-guard) plus CodeQL; D) a completed Qodo PR review whose commit is the current head, no valid High/Medium open, Low listed in the PR; E) a human admin label for any src/tax change.
What happens when a gate fails or needs my decision: a failed check or a valid High/Medium finding goes back to the agent; a disputed finding comes to me with evidence (example: a BR-CO-25 finding, but that rule is not in the Peppol 3.0.21 bundle we pin); only I dismiss findings; after 3 fix rounds the agent stops and labels needs-human; tax changes wait for me.

## What happened

Ticket or PR used to check the diagram: https://github.com/LSUDOKO/wright/issues/10 → https://github.com/LSUDOKO/wright/pull/14
Did it reach main? If not, which gate stopped it? Yes, merged as 69c5592 after CI green and a completed Qodo review on the merged head (16 findings, all fixed). tax-guard first blocked it as designed.
Where I had to step in and why: I pre-authorised, once, the agent to add the tax-approved label for this first src/tax PR, so the human gate was stepped around; the agent disclosed it in the PR and my review of the tax code is still on my list. I also judged the BR-CO-25 disagreement.
Any gap I found or improvement I made: tax-guard checks that the label came from an admin, but the agent used my admin token, so the gate cannot tell us apart: agents must run under their own identity. The automated agent workflow has no Qodo fix loop yet. Qodo's severity labels (action required / remediation recommended / informational) are not mapped to my High/Medium/Low gate yet.
Steps still planned: Codebase Wisdom on every ticket; the label-triggered agent (workflow in PR #20, not merged, never run); the Qodo loop inside that agent.
````

## Update 2026-12-03: second trace, ticket #36 → PR #37 → main

Checked 2026-12-03 ~04:15 UTC with `gh issue view 36`, `gh pr view 37`, `gh pr checks 37`, the check
runs of both PR commits, the PR reviews and comments, and
`qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/37 --json`.

PR #37 has two commits: `4763ec9` (the agent's work, 06:04:25Z) and `37b3da5` (merge of `main` into
the branch, 06:07:59Z, the head at merge). Changed files: the BR-06 fixtures, `src/ubl/build.ts`
(rule comment), `src/ubl/*.test.ts`, `src/ubl/fixtures.ts`, CHANGELOG. Nothing under `src/tax/**`.

| Step in the diagram     | What happened (verified)                                                                                                                                                                                                                                                                                                                          | Mark           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Ticket                  | [#36](https://github.com/LSUDOKO/wright/issues/36), opened 06:01:03Z by `pnpm rules-to-issues` (labels `rule`, `needs-triage`); AC = BR-06 with the official rule text and XPath test                                                                                                                                                             | used           |
| Codebase Wisdom         | not run for this ticket                                                                                                                                                                                                                                                                                                                           | **PLANNED**    |
| ready-for-agent trigger | not used: the human picked the ticket and started the same agent prompt and allow-list from the local Claude Code CLI (day-04.md)                                                                                                                                                                                                                 | **PLANNED**    |
| Implementation + Gate A | `4763ec9`; the PR body has the real output: vitest `48 passed (48)`, `pnpm oracle` → `17 documents, 0 problem(s)`, with `fixtures/rules/BR-06/invalid.xml app=[BR-06] oracle=[BR-06]`                                                                                                                                                             | used           |
| Gate B (local review)   | **not run.** PR body: "Local `qodo review`: not run. The CLI is installed, but running it needed an approval that this agent session did not have."                                                                                                                                                                                               | **skipped**    |
| PR                      | [#37](https://github.com/LSUDOKO/wright/pull/37) with `Closes #36`, AC and rule text, "AI-written / human-decided" section                                                                                                                                                                                                                        | used           |
| Gate C                  | on head `37b3da5`: `ci`, `lint, types, tests, build, e2e`, `validator oracle (KoSIT) agreement`, `tax-guard`, CodeQL all pass. Same checks also passed on `4763ec9`                                                                                                                                                                               | used           |
| Gate D (hosted review)  | Qodo "Code Review by Qodo" posted 06:06:58Z: 1 finding, `informational` ("BR-06 fixture helper is just the sample invoice renumbered"), no High/Medium. Qodo workflow "Auto-approve low-risk PRs" approved the PR (review on `37b3da5`). The review session for the merge-commit head `37b3da5` shows `status: skipped`, `review_complete: false` | used, see note |
| Gate E (tax)            | no `src/tax/**` change, `tax-guard` passed without a label                                                                                                                                                                                                                                                                                        | not applicable |
| Merge                   | merged by LSUDOKO (human) 2026-12-02T06:12:31Z as `0de9353`; issue closed 06:12:33Z                                                                                                                                                                                                                                                               | reached main   |

Note on gate D: Qodo reviewed the agent's change and approved the PR; its session for the final head,
which only merged `main` into the branch, was skipped. The gate as written asks for a completed review
on the current head, so a stricter run would re-request the review after the merge commit.

Compared with the first trace: the human gate (E) was not stepped around this time, and the human
merged. What is left for DONE: run gate B (local `qodo review`) on the next ticket before its PR.
