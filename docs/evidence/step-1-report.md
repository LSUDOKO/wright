# Step 1 report — facts, validator spike, foundation

Date: 2026-12-02. Everything below is real command output from this machine (Arch Linux,
Node 22.22.2, OpenJDK 27, saxon-js 2.7.0, KoSIT validator 1.6.3).

## A. Verified facts

Full write-up with a source link for every claim: [docs/research/facts.md](../research/facts.md).
Summary:

| Topic                  | Finding                                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| EN 16931 artifacts     | `validation-1.3.17` (2026-10-12), EUPL-1.2                                                                                                                                                                         |
| Peppol BIS 3.0         | Latest tag 3.0.22 (Oct 2026 hotfix); KoSIT bundles 3.0.21. No licence file in the OpenPeppol repo (see ADR 0002)                                                                                                   |
| KoSIT validator        | v1.6.3 (2026-08-20, security fix GHSA-hg2c-p2m3-q29m), Apache-2.0, Java 11+, no official Docker image → we run the jar on `actions/setup-java`                                                                     |
| saxon-js / xslt3 2.7.0 | Free Saxonica licence; deployment and unmodified binary redistribution in an app allowed with notice; not open source                                                                                              |
| Mandates               | Belgium B2B since 2026-01-01 (Peppol by default); Germany receive since 2025, issue 2027/2028; France receive + large issuers since 2026-09-01, SMEs 2027-09-01; Poland KSeF (own FA(3) format) 2026; EU ViDA 2030 |

## B. Validator spike

Both layers run the **same XSLT files** from the KoSIT Peppol BIS 3.0.21 configuration:
`CEN-EN16931-UBL.xslt` and `PEPPOL-EN16931-UBL.xslt`.

**Compile (xslt3 → SEF):** 21.9 s and 6.6 s; SEF files 6.5 MB and 1.7 MB.

**Official Peppol examples, both layers** (`pnpm oracle`):

```
ok   official:Allowance-example.xml  app=[] oracle=[] xsd=Y
ok   official:Vat-category-S.xml  app=[] oracle=[] xsd=Y
ok   official:base-creditnote-correction.xml  app=[] oracle=[] xsd=Y
ok   official:base-example.xml  app=[] oracle=[] xsd=Y
ok   official:base-negative-inv-correction.xml  app=[] oracle=[] xsd=Y
ok   official:vat-category-E.xml  app=[] oracle=[] xsd=Y
ok   official:vat-category-O.xml  app=[] oracle=[] xsd=Y
ok   official:vat-category-Z.xml  app=[] oracle=[] xsd=Y

8 documents, 0 problem(s)
```

**A corrupted invoice** (base-example with `TaxAmount` 25.00 → 925.00):

Layer 1 (SaxonJS, `src/validate/engine.ts`):

```
{"valid":false,"errors":["BR-CO-15","BR-CO-17","BR-S-09"],"ms":521}
```

Layer 2 (KoSIT validator):

```
|...|   Y   |    N     |  REJECT  |[BR-CO-15]-Invoice total amount with VAT (BT-112) = Invoice |
Acceptable:  0  Rejected:  1
code="BR-CO-15" code="BR-CO-17" code="BR-S-09"
```

Both layers agree. **Result: saxon-js can run the official artifacts; no downgrade needed.**

Finding along the way: KoSIT only runs Schematron when the Peppol scenario matches
(`CustomizationID`) and the XSD passes. The plain CEN examples do not match the Peppol scenario, so
the agreement check now compares only documents where KoSIT actually ran Schematron and says so for
the rest.

## C/D. Foundation

See PR #1, [docs/PLAN.md](../PLAN.md) and [docs/HUMAN_TODO.md](../HUMAN_TODO.md).
