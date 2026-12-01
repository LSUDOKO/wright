# ADR 0001 — Two validation layers using the same official XSLT bytes

- Status: accepted (agent default, human review pending — see docs/HUMAN_TODO.md)
- Date: 2026-12-02

## Context

The definition of done for every ticket is "the official validator passes". The deployed app on
Vercel must also validate uploaded invoices, but Vercel functions cannot run a Java validator.

## Options

1. In-app only: SaxonJS runs the official Schematron XSLTs. Risk: we trust our own wiring.
2. Java only (KoSIT validator) behind a separate container host. Cost, cold starts, another service.
3. **Both**: SaxonJS in the app (layer 1) and the KoSIT validator in CI (layer 2), running the
   **same XSLT bytes** from the KoSIT Peppol BIS 3.0.21 configuration. CI fails if they disagree.

## Decision

Option 3. The spike (docs/evidence/step-1-report.md) showed both layers accept the official
Peppol examples and both report exactly `BR-CO-15, BR-CO-17, BR-S-09` for a corrupted total.

Peppol BIS 3.0.22 exists (October 2026 hotfix), but KoSIT has no 3.0.22 bundle yet. We pin 3.0.21
so both layers stay identical. Upgrade path: bump `artifacts/artifacts.lock.json` when KoSIT ships
3.0.22, re-run `pnpm oracle`.

## Consequences

- Layer 1 checks Schematron only. XSD structure is checked by layer 2 in CI. The UI says so.
- KoSIT runs Schematron only when the Peppol scenario matches and the XSD is valid; the agreement
  check only compares documents where both ran, and reports the others.
- How to reverse: drop the `oracle` job; nothing in the app depends on it.
