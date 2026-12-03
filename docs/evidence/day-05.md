# Day 5 — Make your factory self-improve

Challenge: Discussion #7. Evidence collected 2026-12-01 ~23:30 UTC (2026-12-02 local time).

**Status: DONE (2026-12-02, re-checked 2026-12-03).** The rule is saved in both places: Qodo
Review Standards (active, scope `/lsudoko/wright/src/app/`) and AGENTS.md rule 6 (PR #47, merged).
See the two updates at the end. The original PARTIAL text below is kept as history.

## Path 1: rules Qodo discovered

Checked with the read-only CLI (the portal was not opened):

```
$ qodo read rules list --state pending --json
{"totalCount":0}
$ qodo read rules metadata --json
{..., "sourceTypes":["User","Qodo Library","Code Patterns","Compliance Checklist","Repository File"]}
```

`qodo read rules list` (all states) returns 5 rules, all `sourceType=User` (the AGENTS.md rules, see
day-02.md). **No pending rules and no mined (`Code Patterns`) rules exist yet.** The repository is one
day old with 6 reviewed PRs, so Rule Miner had little history. Not checked: the portal's own Pending
rules / Mined Pattern views (human step).

## Path 2: coding-agent proposal

The agent read the Qodo findings on PRs #2, #11, #14, #16, #18, #20 (`qodo read pr-review-session
findings`) and the code. Three candidates, each grounded in a finding or a file:

### Candidate A (chosen): a shown verdict belongs to the exact XML that was checked

| Source                                                                      | Finding                                                                     |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| PR [#11](https://github.com/LSUDOKO/wright/pull/11), `validate-form.tsx:38` | `327a4676` action_required: "Edited invoices keep an old verdict"           |
| PR #11, `validate-form.tsx:25`                                              | `db1ce434` remediation_recommended: "An earlier upload can replace new XML" |
| PR [#18](https://github.com/LSUDOKO/wright/pull/18), `editor.tsx:76`        | `a1e9adfb` action_required: "Edits can show an outdated rule verdict"       |

The same bug class shipped twice, in two different pages, a day apart. Both fixes use the same
pattern (a version counter; late results dropped; see `src/app/validate/validate-form.tsx` lines
19-66 and commit 28b6752 "Verdict is tied to the exact XML it checked"). No existing rule covers it:
AGENTS.md rules 1-5 are about money, rounding, rule IDs, fixtures and test data.

Deliberate convention, not incidental: the fix commits state it as a design rule, and the
"Not legal or tax advice" requirement means a stale PASS shown for edited XML would be the worst
possible error in this app.

### Candidate B (refinement of rule 1): money representation

AGENTS.md rule 1 says money is "an integer number of minor units (cents)". The code
(`src/money/decimal.ts`: "Exact decimals as scaled integers: value = units / 10^scale") uses scaled
bigint decimals, because prices and quantities have up to 4 decimals before rounding. Qodo rule
5060865 already says "… or as a scaled bigint decimal". So AGENTS.md and the Qodo rule disagree.
Proposal: change AGENTS.md rule 1 to match the code and the Qodo rule.

### Candidate C (rejected for now): editor checks mirror the builder

Seven findings on PR #14 were values that `docProblems` (`src/ubl/check.ts`) accepted but that
`buildUbl` wrote into invalid XML (24d957df, f9b85cbf, 24451bed, 3000a45e, b9b49c5c, 0617e9f8,
f40b7239). Rejected as a separate rule: AGENTS.md rule 4 ("the validator is the judge") plus the
property test already catch the XML side; a new rule would overlap. Kept as a note for the next
`src/ubl` ticket.

## Proposed AGENTS.md change (not applied; for the human's PR)

Two edits, shown as text to paste (not as a patch). In "Project rules", rule 1 becomes:

```markdown
1. **Integer money.** Applies to everything under `src/**`. Every monetary amount is an integer
   number of minor units (cents) of its ISO 4217 currency, or an exact scaled bigint decimal
   (`src/money/decimal.ts`) before rounding; never store or compute money in floating point, and
   never call `toFixed`, `Math.round` or `parseFloat` on an amount.
   _Why:_ floats produce one-cent errors, and one cent is enough to fail BR-CO-10 to BR-CO-16.
```

and a new rule 6 goes after rule 5:

```markdown
6. **A verdict belongs to its document.** Applies to `src/app/**`. A validation result, rule
   problem or "ready to download" state on screen must belong to the exact XML or draft that was
   checked. An edit, upload or other-tab change clears it, and a late response for older input is
   dropped. _Why:_ a stale PASS for an edited invoice is the worst error this app can show
   (Qodo 327a4676 on #11 and a1e9adfb on #18: the same bug shipped twice).
```

## Human steps

1. Qodo portal → Review Standards → **Pending rules**, and **Rules** filtered by source type
   **Mined Pattern**: confirm there is still nothing for LSUDOKO/wright.
2. Decide on candidates A and B. If accepted: open a PR with the diff above (branch
   `docs/agents-rule-6`), review and merge it.
3. Add the rule in Qodo with the same wording, scope `/lsudoko/wright/` (Review Standards → Add rule,
   or **Import rules and skills** with AGENTS.md as the source), and update rule 5060865 if B is
   accepted. Check it shows as **active**.
4. Fill in the status and link below, then post in Discussion #7.

## Discussion reply (paste into Discussion #7; fill in the PR link and status)

```markdown
## My rule

Path: coding-agent proposal (Qodo had no pending or mined rules for the repo yet: `qodo read rules list --state pending` → 0)
Original suggestion and source evidence (review links or files): "A shown verdict belongs to the exact XML that was checked." Evidence: Qodo finding 327a4676 "Edited invoices keep an old verdict" on https://github.com/LSUDOKO/wright/pull/11 and a1e9adfb "Edits can show an outdated rule verdict" on https://github.com/LSUDOKO/wright/pull/18; both fixes use the same version-counter pattern (src/app/validate/validate-form.tsx).
Rule I chose to keep or refine: "A verdict belongs to its document. A validation result, rule problem or 'ready to download' state on screen must belong to the exact XML or draft that was checked; an edit, upload or other-tab change clears it, and a late response for older input is dropped."
Where it applies and why: src/app/** (the check page and the editor). A stale PASS for an edited invoice is the worst error this app can show, and the same bug shipped twice in two pages.

## My decision

What I accepted, changed, or rejected, and why: accepted the verdict rule (narrowed from "all UI state" to validation results and download readiness). Also accepted a refinement of rule 1: AGENTS.md said "integer minor units" but the code and the Qodo copy of the rule use exact scaled bigint decimals before rounding. Rejected "editor checks mirror the builder": real pattern (7 findings on PR #14) but it overlaps the existing "validator is the judge" rule.
PR link or portal screenshot: <PR LINK>
Status: <PR awaiting merge / active>
What still needs help, if anything: adding the rule in Qodo Review Standards (our rules are hand-created there, not imported from AGENTS.md, so a merged PR alone does not reach the reviewer).
```

## Update 2026-12-02: portal checked, rule added

- **Pending rules** (Qodo portal → Rules → Pending rules): empty, "There's nothing to show".
  ![Qodo pending rules: empty](img/day-05-qodo-pending-rules.jpg)
- **Candidate A accepted** and added to Qodo Review Standards with the CLI
  (`qodo rules create`): rule `5062817`, "A shown verdict belongs to the exact XML or draft that
  was checked", category Correctness, severity error (shown as High), scope
  `/lsudoko/wright/src/app/`, state `active`. The rules list now shows 6 active user rules.
  ![Qodo rules list with the new rule](img/day-05-qodo-rules.jpg)
- **AGENTS.md:** the rule 6 text and the candidate B wording for rule 1 are in a separate PR on
  branch `docs/agents-rule-6`, merged as PR #47.
- Name and email in the screenshots are blacked out.

## Update 2026-12-03: re-checked

Read-only checks run 2026-12-03 04:11 UTC:

```
$ qodo read rules list --json            # name | state | severity | scopes | sourceType
Invoicewright: synthetic data only                                   | active | error   | /lsudoko/wright/         | User
Invoicewright: round only in src/money/round.ts                      | active | error   | /lsudoko/wright/         | User
Invoicewright: integer money in minor units                          | active | error   | /lsudoko/wright/         | User
Invoicewright: generated XML needs a rule fixture                    | active | error   | /lsudoko/wright/         | User
Invoicewright: cite the business rule ID                             | active | warning | /lsudoko/wright/         | User
A shown verdict belongs to the exact XML or draft that was checked   | active | error   | /lsudoko/wright/src/app/ | User
$ qodo read rules list --state pending --json
{"page":1,"totalCount":0,"rules":[]}
$ gh pr view 47 --json state,mergedAt
MERGED 2026-12-02T08:27:22Z  "docs: AGENTS.md rule 6 and money wording in rule 1 (Day 5)"  (2555ddc)
```

AGENTS.md on `main` carries rule 6, "A verdict belongs to its document". Nothing new was created
today: adding the rule again would only make a duplicate. Still not seen: mined (`Code Patterns`)
rules, because Qodo has proposed none for this repository.
