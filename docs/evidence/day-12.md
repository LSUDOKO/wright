# Day 12: give your factory the full picture

**Status: DONE**, with one honest limit: the source link and the review predate this write-up
(they were part of the normal PR #14 flow), and "Qodo read the ticket" is shown only by what Qodo
itself cites, not by any access log.

Challenge text: Discussion #14 (`.cache/challenges/d14.md`).

## Source, PR and the one expectation

- Ticket: [#10 feat: money, VAT breakdown and UBL builder](https://github.com/LSUDOKO/wright/issues/10)
- PR: [#14](https://github.com/LSUDOKO/wright/pull/14), description starts with `Closes #10`
  (GitHub Issues on a GitHub repo: an issue reference in the PR description is the documented
  connection; no extra integration needed).
- **Expectation** (ticket #10, "Acceptance criteria", last-but-two bullet):
  > PEPPOL-EN16931-R120: line net = quantity x price, within 0.02.

## Evidence Qodo used the source

The hosted review session (`qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/14 --json`)
has two findings whose evidence cites the ticket as a source of type `ticket`:

```
"id":"161634c7-bb10-49be-bbd2-06367a5372b7","title":"Yen lines can break the 0.02 tolerance", ... "git_sha":"1311ddd5268ffb55fa9034dce07fff0ad5eee86c",
  "citations":[ ... {"source_type":"ticket","source":"https://github.com/LSUDOKO/wright/issues/10"}]
"id":"5282d483-eaed-4c9f-a8d8-682915a6ab4a","title":"Yen lines can miss the 0.02 line tolerance", ... "git_sha":"1311ddd5268ffb55fa9034dce07fff0ad5eee86c",
  "citations":[ ... {"source_type":"ticket","source":"https://github.com/LSUDOKO/wright/issues/10"}]
```

Finding text (5282d483): "`lineNet` rounds quantity × price to the currency exponent, which is
0 for JPY, so 1 × 1.3375 becomes 1 and misses the exact product by 0.3375, beyond the 0.02 allowed
by PEPPOL-EN16931-R120."

**Checked against source and code:** correct. At commit `1311ddd` the editor accepted JPY and the
property test only generated EUR, so the R120 tolerance was never exercised for zero-decimal
currencies. That is exactly the ticket's R120 expectation, which our own tests had missed.
Both findings have `attribution_status: "implemented"`; the fix is `withinR120()` in
`src/ubl/check.ts` (called from `docProblems`).

## Implementation and behaviour check (run today on `main` at `7352b61`)

```
$ pnpm exec vitest run src/ubl/build.test.ts -t "R120" --reporter=verbose
 ✓ src/ubl/build.test.ts > review fixes > flags bad dates, codes and yen lines that R120 would reject 4ms
 Test Files  1 passed (1)
      Tests  1 passed | 9 skipped (10)
```

Behaviour check (calls `docProblems` from `src/ubl/check.ts` on the sample invoice with one JPY line):

```
JPY 1 x 1.3375: [{"field":"lines.0.price","message":"Quantity x price must come to a whole amount in JPY (PEPPOL-EN16931-R120)."}]
JPY 1 x 1500: []
```

Both layers of the official validator on all fixtures (`pnpm oracle`, Java 27, run today):

```
ok   fixtures/rules/BR-CO-14/valid.xml  app=[] oracle=[] xsd=Y
ok   fixtures/rules/BR-CO-14/invalid.xml  app=[BR-CO-14,BR-CO-15] oracle=[BR-CO-14,BR-CO-15] xsd=Y
... (13 more ok lines)
15 documents, 0 problem(s)
```

**Miss:** no fixture under `fixtures/rules/` has a JPY document, so the oracle does not judge R120
for a zero-decimal currency; only the unit test does. Follow-up: add a JPY fixture to
`fixtures/rules/PEPPOL-EN16931-R120/`.

## Discussion reply

```markdown
## My source and PR

Project and PR (include reviewed commit): Invoicewright, https://github.com/LSUDOKO/wright/pull/14; Qodo review session 2257500 completed on 9a5c32c; the ticket-citing findings were raised on 1311ddd.
Ticket, specification, or design link (or redacted excerpt): https://github.com/LSUDOKO/wright/issues/10
One expectation and its location in the source: issue #10, Acceptance criteria: "PEPPOL-EN16931-R120: line net = quantity x price, within 0.02."

## Qodo's connection

Provider and setup used (new or existing): GitHub Issues on a GitHub repository, existing (no extra integration needed).
Source reference added to the PR description: "Closes #10" at the top of the PR #14 description.
Evidence that access/configuration applies to this repo and source (no secrets): Qodo findings 161634c7 and 5282d483 list {"source_type":"ticket","source":"https://github.com/LSUDOKO/wright/issues/10"} in their evidence citations.

## What I verified

Implementation and relevant test/behavior check, with result: withinR120() in src/ubl/check.ts; `pnpm exec vitest run src/ubl/build.test.ts -t "R120"` 1 passed; docProblems on a JPY line 1 x 1.3375 returns "Quantity x price must come to a whole amount in JPY (PEPPOL-EN16931-R120)", 1 x 1500 returns no problem; `pnpm oracle` 15 documents, 0 problems (run on main 7352b61).
Qodo review link or screenshot: https://github.com/LSUDOKO/wright/pull/14#issuecomment-7327895627
Specific evidence that review used the source, or why I couldn't confirm it: the two R120 findings cite issue #10 as a "ticket" source and quote the 0.02 tolerance from it. This shows Qodo linked the ticket; it does not prove it read every criterion.
Requirement-related findings or misses, checked against source and code: caught: JPY (0 decimals) lines could exceed the 0.02 R120 tolerance while totals still reconciled; correct, fixed with a regression test. Missed by everyone: there is still no JPY fixture, so the official oracle never judges R120 for a zero-decimal currency.

## What changes next

Fix or verification step added (or why none was needed): fixed in PR #14 (withinR120 + test). Next: a JPY fixture under fixtures/rules/PEPPOL-EN16931-R120/ so the oracle covers it.
If using a draft/test PR, the known gap and its current status: not used.
If blocked, what I tried and what remains blocked: nothing blocked.
```
