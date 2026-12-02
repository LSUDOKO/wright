---
name: validate-invoice
description: Validate a UBL 2.1 Invoice or CreditNote XML file against the official EN 16931 and Peppol BIS Billing 3.0 business rules with this repository's validator, and report every failed rule ID. Use when a change touches generated XML (src/ubl, src/tax, src/money), when adding or changing a fixture under fixtures/rules/, when a user asks "is this invoice valid", or before claiming a rule is implemented.
---

# Validate an invoice (Invoicewright)

Checks one UBL XML document with the same official rule sets the app and CI use, and records
which business rules fail. The validator is the judge (AGENTS.md rule 4): do not decide
validity by reading the XML yourself.

## Inputs (ask if missing, do not guess)

1. **The XML file path.** A UBL 2.1 `Invoice` or `CreditNote`. If the user gives no file, STOP
   and ask for one. Do not invent an invoice.
2. **The expectation.** Either "valid" or a list of rule IDs that must fail (for example
   `BR-CO-14`). If unknown, STOP and ask; a result without an expectation proves nothing.
3. **Where to validate.** `local` (default, the code in this checkout) or `production`
   (`https://invoicewright.vercel.app`, which may run older code than `main`).

Synthetic data only (AGENTS.md rule 5). If the file contains what looks like a real company,
VAT number, IBAN or person, STOP and ask before sending it anywhere, and never send it to
production.

## Steps

Run from the repository root.

1. **Artifacts.** `pnpm artifacts`
   Expected: `ok kosit-bis-config sha256=…`, `ok en16931-ubl sha256=…` and either
   `compiled artifacts/sef/…` or `SEF files up to date`. If a SHA-256 check fails, STOP: the
   pinned artifacts changed; report it, do not edit `artifacts/artifacts.lock.json`.

2. **Validate the file (layer 1, SaxonJS, the app's own engine).**
   - local: start the app in the background with `pnpm dev` (port 3000) and wait until
     `curl -s -o /dev/null http://localhost:3000/` answers.
   - production: use base URL `https://invoicewright.vercel.app`.

   Put the path in a single-quoted variable first, so no part of it is ever run by the shell:

   ```bash
   FILE='path/to/invoice.xml'   # single quotes; never paste the path unquoted into the command
   code=$(curl -sS -o /tmp/validate.json -w '%{http_code}' -X POST \
     -H 'Content-Type: application/xml' --data-binary "@$FILE" <base-url>/api/validate)
   echo "HTTP $code"
   jq -r '"ok=\(.ok) valid=\(.valid) busy=\(.busy) type=\(.documentType) error=\(.error)",
          (.failures[]? | "\(.id)\t\(.severity)\t\(.layer)\t\(.location)")' /tmp/validate.json
   ```

   Read the result:
   - `HTTP 503` or `busy=true`: the validator was busy or timed out. Wait 5 s and retry once.
     This is not a verdict on the file.
   - `ok=false` (HTTP 400/413/422, `busy=null`): the input was rejected before validation (not
     XML, not UBL, DOCTYPE, larger than 2 MB). Report the `error` text. Not a rule result.
   - `ok=true valid=true`: no error-level business rule failed. Warnings may still be listed.
     This layer checks Schematron rules only, not XML Schema (XSD) structure: see step 4.
   - `ok=true valid=false`: each `error` line is a failed business rule. The order of
     failures is not meaningful; compare them as a set.

3. **Compare with the expectation.** "valid" must give `valid=true`, and when the file is not
   run through step 4 say so: "valid against the business rules; XML Schema not checked". A list of rule IDs must
   all appear as `error` lines. Extra failed rules are a finding too (for example a one-cent
   VAT total error fails both `BR-CO-14` and `BR-CO-15`); report them, do not hide them.

4. **Layer 2, the KoSIT reference validator (only if the file is, or becomes, a fixture under
   `fixtures/rules/<RULE-ID>/`).** Needs Java 17+ (`java -version`). If Java is missing, STOP
   step 4 and say layer 2 was not run.

   ```bash
   pnpm artifacts --oracle
   pnpm oracle
   ```

   Expected: one `ok` line per document, `app=[…]` equal to `oracle=[…]`, `xsd=Y`, and the
   last line `N documents, 0 problem(s)`. Apart from that summary line, any line not starting with
   `ok` is a disagreement or a broken `scenario.json` expectation: STOP and report it. A summary
   with more than 0 problems is a failure too.

5. **Stop the dev server** if you started one.

## Evidence to save

Paste into the PR "Evidence" section or the task notes, exactly as printed (trimmed, never
edited):

- the commit (`git rev-parse --short HEAD`) and where you validated (local or production),
- the `HTTP` line and `jq` output from step 2,
- the expectation and whether it held,
- the `pnpm oracle` summary from step 4, or the reason it was not run.

Always add the line **"Not legal or tax advice."** next to the result.

## Stop and ask for input when

- no XML file, or no expectation, was given;
- the root element is not `Invoice` or `CreditNote` (`ok=false`, "Not a UBL Invoice or
  CreditNote document.");
- the document needs rules outside Peppol BIS 3.0.21 (another CIUS, XRechnung, FA(3));
- `pnpm artifacts` fails a checksum, or Java is missing for step 4;
- the file may contain real personal or company data.

## Known-good references

- `fixtures/rules/BR-CO-14/valid.xml` → `ok=true valid=true`, no failures.
- `fixtures/rules/BR-CO-14/invalid.xml` (total VAT 138.62 instead of 138.61) → `valid=false`
  with `BR-CO-14` and `BR-CO-15`.
- `fixtures/rules/BR-61/invalid.xml` → `valid=false` with `BR-61`.
