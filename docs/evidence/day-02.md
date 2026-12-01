# Day 2 — Your factory, your rules

Challenge: Discussion #4. Evidence collected 2026-12-01 ~23:30 UTC (2026-12-02 local time); work done 2026-12-01 UTC.

**Status: DONE**, with one caveat: the five rules exist in Qodo as hand-created (`User`) rules, not as
an import of AGENTS.md, so a push to AGENTS.md does not sync them. Posting the reply is a human step.

## Steps and evidence

| #   | Step                                        | Status | Evidence                                                                                                                                                                                                      |
| --- | ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | AGENTS.md with description, commands, rules | DONE   | [AGENTS.md](https://github.com/LSUDOKO/wright/blob/main/AGENTS.md): description, setup + verification commands, 5 rules each with "Applies to" and "Why", a protected path, a working agreement.              |
| 2   | Commit, push, check Review Standards        | DONE\* | Committed in caa888f (PR #2, merged to `main`). `qodo read rules list` shows 5 active rules scoped to `/lsudoko/wright/`, one per AGENTS.md rule. \*Source type is `User`, not `Repository File`; see caveat. |
| 3   | Nominate the most opinionated rule          | DONE   | Rule 4 "The validator is the judge", below. Posting is a human step.                                                                                                                                          |

## Real output: the rules in Qodo

`qodo read rules list --page-size 100 --json`, projected with `jq` to id, name, state, severity,
category, source type and scopes (the `source` field holds the account email and is left out):

```
5060874 | Invoicewright: synthetic data only            | state=active sev=error   cat=Compliance    sourceType=User scopes=["/lsudoko/wright/"]
5060868 | Invoicewright: round only in src/money/round.ts | state=active sev=error cat=Architecture  sourceType=User scopes=["/lsudoko/wright/"]
5060865 | Invoicewright: integer money in minor units   | state=active sev=error   cat=Correctness   sourceType=User scopes=["/lsudoko/wright/"]
5060872 | Invoicewright: generated XML needs a rule fixture | state=active sev=error cat=Testability sourceType=User scopes=["/lsudoko/wright/"]
5060869 | Invoicewright: cite the business rule ID      | state=active sev=warning cat=Documentation sourceType=User scopes=["/lsudoko/wright/"]
```

`qodo read rules list --state pending --json` → `{"totalCount":0}`.

| AGENTS.md rule                | Qodo rule |
| ----------------------------- | --------- |
| 1. Integer money              | 5060865   |
| 2. One rounding place         | 5060868   |
| 3. Cite the rule              | 5060869   |
| 4. The validator is the judge | 5060872   |
| 5. Synthetic data only        | 5060874   |

## Proof the reviewer used a rule

On PR [#14](https://github.com/LSUDOKO/wright/pull/14), Qodo finding `5c53685e` ("Credit note XML
changes have no oracle fixture", action_required, Testability) cites
`https://app.qodo.ai/rules/5060872?state=active` as its evidence. That is AGENTS.md rule 4. It was
fixed: the PR added `fixtures/rules/BR-61/` from the builder (commit 690d922).

## Caveats found while collecting evidence

- **Not an import.** All five rules have `sourceType=User`. AGENTS.md changes will not update them; the
  rules must be edited in Qodo too, or AGENTS.md must be added as an import source.
- **Drift already exists.** Qodo rule 5060865 says "integer number of minor units … **or as a scaled
  bigint decimal**", which matches the code (`src/money/decimal.ts`: "Exact decimals as scaled
  integers"). AGENTS.md rule 1 still says only "integer number of minor units". Proposed fix in
  [day-05.md](day-05.md).

## Human steps

1. Qodo portal → Review Standards → check the 5 rules above are listed and active for LSUDOKO/wright.
2. Optional, to get the "keeps them in sync on pushes" behaviour: Review Standards →
   **Import rules and skills** → add `AGENTS.md` of LSUDOKO/wright as a source, then deactivate the
   duplicated `User` rules.
3. Post the reply below in Discussion #4.

## Discussion reply (paste into Discussion #4)

```markdown
## My factory’s house rules

AGENTS.md link: https://github.com/LSUDOKO/wright/blob/main/AGENTS.md

## My most opinionated rule

The rule: "The validator is the judge." Any change that alters generated XML adds or updates a fixture under `fixtures/rules/<RULE-ID>/` and `pnpm oracle` must pass: both validation layers (SaxonJS in the app, the official KoSIT validator in CI) agree and the expectation in `scenario.json` holds.
The story behind it (including where it applies): It applies to any change that alters the generated UBL XML. Our own unit tests can share our misunderstanding of a business rule; the official validator cannot. While building the VAT code, Qodo pointed at exactly this rule (finding 5c53685e on PR #14, citing the rule): a change to credit-note payment XML had no fixture, so the oracle never judged it. The fix added a fixture for BR-61 generated by the builder, and both layers reject the old output. I call it "The Validator Is The Judge Rule".
```
