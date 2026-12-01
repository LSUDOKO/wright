# ADR 0002 — Licensing of the validation artifacts

- Status: accepted as a conservative default, **open question for the maintainer**
- Date: 2026-12-02

## Context

- CEN EN 16931 artifacts: EUPL-1.2 (confirmed).
- KoSIT validator and configuration: Apache-2.0 (confirmed). The bundled Peppol/CEN XSLTs have no
  licence header of their own.
- OpenPeppol `peppol-bis-invoice-3`: no licence file. The only terms found are a 2014 OpenPeppol
  document placing BIS _specifications_ under CC BY-NC-ND. Unclear whether that covers the 2026
  validation artifacts. Sources: docs/research/facts.md §3.
- SaxonJS (free Saxonica licence) runs XSLT only after compiling it to SEF.

## Options

1. Commit the XSLTs/SEF to the repo. Rejected: redistributes material with unclear terms.
2. Validate Peppol rules in CI only; app shows EN 16931 results only. Safest, weaker product.
3. **Download at build time from the official sources (pinned, SHA-256), compile to SEF, never
   commit; attribute OpenPeppol and CEN; keep the rules' meaning unchanged.**

## Decision

Option 3 for now: it is how public validators commonly operate and keeps nothing third-party in the
repo. Non-commercial hackathon project.

## Follow-up (human)

Ask OpenPeppol (service desk) to confirm the terms for using the BIS 3.0 validation artifacts in a
free online validator. If they object, switch to option 2 by removing `peppol-ubl.sef.json` from
`src/validate/engine.ts` RULE_SETS.
