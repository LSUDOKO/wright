# Day 3 — Connect your factory to the backlog

Challenge: Discussion #5. Evidence collected 2026-12-01 ~23:30 UTC (2026-12-02 local time); the tickets were worked on 2026-12-01 UTC.

**Status: DONE** for the three merged tickets, with one gap found (below) and no rule or skill change
made after the reviews. Posting the reply is a human step.

## Ticketing connection

- Ticketing system: **GitHub Issues** on LSUDOKO/wright.
- Connection: the **`gh` CLI** (authenticated). The coding agent lists and reads tickets with
  `gh issue list` / `gh issue view`. Qodo's read tools can also read them
  (`qodo read codebase get-issue`, `list-issues`).

Real output, run 2026-12-01 ~23:20 UTC (author line trimmed):

```
$ gh issue list -R LSUDOKO/wright --state all
19	OPEN	factory: rule coverage, rules-to-issues and the agent workflow	factory, infra	2026-12-01T22:56:25Z
17	OPEN	feat: invoice editor with XML and PDF download	feature, ui	2026-12-01T22:54:39Z
15	CLOSED	ci: CodeQL code scanning	infra	2026-12-01T23:03:13Z
10	CLOSED	feat: money, VAT breakdown and UBL builder	rule, feature	2026-12-01T22:51:45Z
9	CLOSED	feat: check-an-invoice page	feature, ui	2026-12-01T22:46:16Z
3	CLOSED	perf: run SaxonJS validation off the request thread	infra, needs-triage	2026-12-01T22:20:33Z
1	CLOSED	chore: project foundation and validator spike	factory, infra	2026-12-01T22:19:07Z

$ gh issue view 9 -R LSUDOKO/wright
title:	feat: check-an-invoice page
state:	CLOSED
labels:	feature, ui
--
## Goal
A page where anyone can paste or upload a UBL 2.1 Invoice or CreditNote and see which official business rules it breaks.

## Acceptance criteria
- Paste or upload (≤ 2 MB) XML; POST to `/api/validate`.
- Each failed rule shows its official ID (e.g. BR-CO-15), severity, message and location.
- The rule sets that ran and what is not checked (XSD) are stated.
- "Not legal or tax advice" next to every result and in the footer.
- Loading, error and busy states. Works in light and dark mode.
```

## Ticket → branch → PR

| Ticket                                             | Branch                 | PR                                               | Merged  | Qodo findings (read 2026-12-01 ~23:20 UTC)        |
| -------------------------------------------------- | ---------------------- | ------------------------------------------------ | ------- | ------------------------------------------------- |
| [#9](https://github.com/LSUDOKO/wright/issues/9)   | `feat/import-validate` | [#11](https://github.com/LSUDOKO/wright/pull/11) | 837a1f0 | 5, all `implemented`; review covers head 1f0cfb1  |
| [#10](https://github.com/LSUDOKO/wright/issues/10) | `feat/invoice-core`    | [#14](https://github.com/LSUDOKO/wright/pull/14) | 69c5592 | 16, all `implemented`; review covers head 9a5c32c |
| [#15](https://github.com/LSUDOKO/wright/issues/15) | `ci/codeql`            | [#16](https://github.com/LSUDOKO/wright/pull/16) | 7352b61 | 2, all `implemented`; review covers head c52bd91  |

Each PR body starts with `Closes #N` and lists the ticket's acceptance criteria (for #14 with the rule
ID and the official rule text). Qodo used the ticket as context: findings 161634c7 and 5282d483 on #14
cite `https://github.com/LSUDOKO/wright/issues/10` as evidence.

### Acceptance criteria checked by running the behaviour (ticket #10)

Run 2026-12-01 ~23:27 UTC on `main` (7352b61). The vitest output was piped through
`grep -E "✓|✗|×|Tests"` and is shown **trimmed** (`...` marks left-out passing lines: the fixture,
money and other build tests); the full unfiltered run `pnpm exec vitest run` printed
`Test Files 4 passed (4)`, `Tests 32 passed (32)`.

```
$ pnpm exec vitest run --reporter=verbose src/ubl src/tax src/money | grep -E "✓|✗|×|Tests"
...
 ✓ src/ubl/build.test.ts > buildUbl > the sample invoice and credit note pass every official rule 742ms
 ✓ src/ubl/build.test.ts > buildUbl > any generated invoice passes every official rule 5412ms
...
 ✓ src/ubl/build.test.ts > review fixes > keeps rates that differ in the 7th decimal apart and merges 21 with 21.00 1ms
 ✓ src/ubl/build.test.ts > review fixes > flags bad dates, codes and yen lines that R120 would reject 0ms
 ✓ src/ubl/build.test.ts > review fixes > a credit note with a due date but no IBAN passes every official rule 67ms
 ✓ src/ubl/build.test.ts > second review fixes > rejects inherited object keys as currencies, year 0000 and bad schemes; requires a due date 1ms
 ✓ src/ubl/build.test.ts > writes a padded endpoint scheme trimmed (24d957df) 1ms
      Tests  18 passed (18)

$ pnpm oracle
ok   fixtures/rules/BR-61/invalid.xml  app=[BR-61] oracle=[BR-61] xsd=Y
ok   fixtures/rules/BR-61/valid.xml  app=[] oracle=[] xsd=Y
ok   fixtures/rules/BR-CO-14/invalid.xml  app=[BR-CO-14,BR-CO-15] oracle=[BR-CO-14,BR-CO-15] xsd=Y
ok   fixtures/rules/BR-CO-14/valid.xml  app=[] oracle=[] xsd=Y
...
ok   official:base-example.xml +1 cent TaxInclusiveAmount  app=[BR-CO-15,BR-CO-16] oracle=[BR-CO-15,BR-CO-16] xsd=Y

15 documents, 0 problem(s)
```

Edge/failure case: `fixtures/rules/BR-CO-14/invalid.xml` raises the total VAT by 0.01; both the
in-app layer and the KoSIT oracle reject it with BR-CO-14 and BR-CO-15. `BR-61/invalid.xml` is the
builder's output before a review fix (credit transfer without an account); both layers reject it.

### Qodo findings investigated (ticket #10 / PR #14)

- **Caught what mattered:** `c63157cd` (action_required) a credit note with a due date but no IBAN
  failed BR-61; `878c435f` (action_required) VAT rows keyed on a 6-decimal rounded rate could merge two
  rates; `5c53685e` (action_required) credit-note XML changed without an oracle fixture (cites AGENTS.md
  rule 4 as Qodo rule 5060872). Qodo's stored record has these **3** action_required findings; the
  PR #14 body says "2 action required", which undercounts.
- **Disputed:** `86e60620` "Invoices without a due date fail validation" (BR-CO-25). BR-CO-25 is not
  in the Peppol BIS 3.0.21 rule bundle we pin (re-checked: `grep -c BR-CO-25` gives 0 in both
  `CEN-EN16931-UBL.xslt` and `PEPPOL-EN16931-UBL.xslt`), so the validator does not fail them. We still made the
  editor require a due date when an amount is due, because EN 16931 states BR-CO-25.
- **Duplicates:** several findings came twice in different words (e.g. 61999882 / 878c435f, 161634c7 /
  5282d483, f9b85cbf / 24451bed).

### What reached the coding agent and what changed

Review feedback reached the code and the tests: the test names carry the review rounds
("review fixes", "second review fixes", "(24d957df)"). Fix commits: acf16f8 (local review), 690d922
(hosted review), 9a5c32c (24d957df).

## Gap found while collecting this evidence

The open PRs [#18](https://github.com/LSUDOKO/wright/pull/18) and
[#20](https://github.com/LSUDOKO/wright/pull/20) say `Closes 17` and `Closes 19` **without `#`**, so
GitHub will not link or auto-close the tickets, and the agent workflow's own completion check
(`agent.yml`, regex `close[sd]? #N`) would treat them as "no PR closes the issue".

## What we did not change

No AGENTS.md rule, skill or review setting was changed after these reviews (`git log -- AGENTS.md`
shows only caa888f). Most findings were input validation in `src/ubl/check.ts` lagging behind what
`src/ubl/build.ts` writes; that is a candidate rule (see day-05.md), not yet adopted.

## Human steps

1. ~~Edit the bodies of PR #18 and #20 to `Closes #17` / `Closes #19`.~~ Done on 2026-12-02: GitHub now lists #17 and #19 as the PRs' closing issues.
2. Post the reply below in Discussion #5.

## Discussion reply (paste into Discussion #5)

```markdown
## My ticketing connection

Ticketing system: GitHub Issues (LSUDOKO/wright)
Connection used (MCP or CLI): CLI (`gh`); Qodo's read tools can read the same issues
How I checked the agent could list and read my tickets: the agent ran `gh issue list --state all` (7 issues) and `gh issue view 9`, which printed the goal and all acceptance criteria.

## Ticket → branch → PR

Ticket link: https://github.com/LSUDOKO/wright/issues/10 (money, VAT breakdown and UBL builder)
Branch and PR link: feat/invoice-core → https://github.com/LSUDOKO/wright/pull/14 (merged)
Acceptance criteria checked, with observed results and evidence: each criterion is a business rule (BR-CO-10, BR-CO-13 to 17, BR-S/Z/E/AE-08, BR-E-10, BR-AE-10, PEPPOL-EN16931-R120). A property test builds 60 random invoices and credit notes and runs them through both official rule sets; `pnpm oracle` runs both validation layers on 15 documents: 0 problems.
Relevant edge or failure case and result: a fixture with total VAT raised by one cent (BR-CO-14 invalid.xml) is rejected by both layers with BR-CO-14 and BR-CO-15; a credit note with a due date but no IBAN now passes (it failed BR-61 before the review fix).
Qodo findings I investigated, including any missed or irrelevant feedback: 16 findings, 3 action required. Valid: BR-61 failure for credit notes without IBAN, distinct VAT rates merged by a rounded key, missing oracle fixture (Qodo cited our AGENTS.md rule). Disputed: "invoices without due date fail validation" — BR-CO-25 is not in the Peppol 3.0.21 bundle, so the validator does not fail them (we required a due date anyway). Several findings were duplicates in different words.
What reached the coding agent and what changed in the fix: all 16 were fixed with regression tests named after the review rounds; fix commits acf16f8, 690d922, 9a5c32c.

Other tickets: #9 → feat/import-validate → https://github.com/LSUDOKO/wright/pull/11 (stale verdict after edit fixed); #15 → ci/codeql → https://github.com/LSUDOKO/wright/pull/16 (CodeQL action pinned to v4 by SHA after review).

## What I learned

Did the factory deliver what the tickets asked for? Yes for #9, #10 and #15 (merged, CI green, Qodo review on the merged head with no open findings). A clean review was not the proof: the oracle and the property test were.
What I updated in the rules, skills, or review setup, and why (or why no update was needed): nothing yet. Most findings were editor checks lagging behind the builder; I am considering a rule for that. I also found that two open PRs wrote "Closes 17" without "#", so those tickets would not close; both PR bodies are now fixed and GitHub links the issues.
```
