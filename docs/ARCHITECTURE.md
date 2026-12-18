# Founder-agent architecture

Invoicewright is a standalone Next.js browser application. Optional accounts/Go/Postgres are not required for the HETIC workflow.

```mermaid
flowchart LR
    S[Founder: agreed work source] --> B[Browser: staged proposal + citations]
    B --> D[Next.js /api/draft: bounded input + quota]
    D --> G[Groq Free: gpt-oss model, one call]
    G --> C[Strict schema + exact source validation]
    C --> B
    B --> H{Human: challenge / reject / apply}
    H -->|Reject| B
    H -->|Apply + human VAT| E[Browser-local invoice draft]
    E --> M[Exact decimal / integer totals]
    M --> V[Next.js /api/validate]
    V --> R[Pinned CEN / Peppol Schematron in SaxonJS workers]
    R --> A{Current pass + human confirmations + approval}
    A -->|Unapproved / failed / edited| E
    A -->|Approved| X[Local XML + PDF + review evidence]
```

## Responsibilities

| Module                                            | Responsibility                                                                                                             |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src/ai/draft.ts`                                 | Strict commercial-field schema; source provenance; excludes model VAT/totals/seller; human VAT application                 |
| `src/ai/sample.ts`                                | Explicitly synthetic, deterministic fixture; zero model calls                                                              |
| `src/app/api/draft/route.ts`                      | Free-plan operator declaration, allowed models, bounded request/response, one model call, usage and private error handling |
| `src/app/new/ai-fill.tsx`                         | Staged proposal, citations, founder challenge/rejection/application and human-only VAT                                     |
| `src/app/new/draft-store.ts`                      | Browser-local draft and monotonic revisions, including edits from other tabs                                               |
| `src/app/new/editor.tsx`                          | Current-document validation, confirmations, approval, hashes and gated exports                                             |
| `src/money/`, `src/tax/`                          | Existing exact financial arithmetic; no model decisions                                                                    |
| `src/ubl/`, `src/pdf/`                            | Existing UBL/PDF generation                                                                                                |
| `src/validate/`                                   | Official business rules, worker concurrency/time/size limits and XML safety checks                                         |
| `factory/scripts/fetch-artifacts.ts`, `oracle.ts` | Pinned validation artifacts and independent reference tests; not runtime inference                                         |

## State and trust boundaries

Source and model responses are untrusted. A schema-valid response is not accepted without exact source evidence for every field; even grounded output needs human judgment. No AI response directly mutates the editor. The founder explicitly supplies VAT before applying proposed lines.

Validation and approval are tied to the exact draft and source-review revision. A new proposal/source, manual edit, reset or other-tab update cannot reuse an old pass/approval. Approval is in-memory; reload requires fresh validation and approval. The evidence file includes the approved draft and validation, source/proposal/challenge/decision, reported usage, hashes and timestamp. It is not an authenticated or tamper-proof approval service.

XML/PDF/evidence downloads are local. No invoice is emailed, payment initiated or external record changed by the core workflow. Optional account saving is exposed only after approval when accounts have been configured.

## Data flow and deployment limits

Drafts persist in browser localStorage. Live extraction sends source text via the app server to Groq; validation sends XML to the app server for in-memory checks. The app does not intentionally persist/log those requests. Host and provider data policies remain independent. Evidence downloads contain private source/invoice data.

The operator must verify Groq Free-plan status; `GROQ_PLAN=free` is a declaration, not billing introspection. Request caps are per instance, not distributed across serverless replicas; provider quota remains authoritative. No paid-provider fallback exists. The keyless sample is clearly labeled and cannot establish live inference reliability.

## Reference validation

The build downloads SHA-256-pinned artifacts and compiles Schematron to SEF for SaxonJS. The existing KoSIT oracle independently checks fixtures. Runtime checks cover business rules, not XSD, tax advice, customer identity or contractual truth. See [Testing](TESTING.md), [Deployment](DEPLOYMENT.md), and [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
