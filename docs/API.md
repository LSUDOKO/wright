# API

Two HTTP APIs. The validation API is part of the Next.js app and is always on. The account API is
the optional Go service in `backend/`.

## `POST /api/validate` (Next.js)

Checks one UBL 2.1 Invoice or CreditNote against the official EN 16931 and Peppol BIS 3.0.21
business rules. Stateless: nothing is stored or logged. Code: `src/app/api/validate/route.ts`.

- Body: the XML document, `Content-Type: application/xml` or `text/xml`, at most 2 MB.
- Documents with a `DOCTYPE` or `ENTITY` declaration are rejected before parsing (XXE).

| Status | Body                                                                                 |
| ------ | ------------------------------------------------------------------------------------ |
| 200    | `{ ok: true, valid, documentType, failures[], ruleSets[], scope, durationMs }`       |
| 400    | `{ ok: false, error }`: empty or unreadable body                                     |
| 413    | `{ ok: false, error: "File is larger than 2 MB." }`                                  |
| 422    | `{ ok: false, error }`: rejected input (DOCTYPE, not well-formed, not UBL)           |
| 503    | `{ ok: false, error, busy: true }` with `Retry-After: 5`: the validator pool is busy |

Each entry of `failures` has the official rule `id`, `severity` (`error` or `warning`), the
official `message`, a simplified XPath `location`, and the rule set (`EN16931` or `PEPPOL`).
Types: `src/validate/types.ts`.

Real calls against the production build (2026-12-02):

```console
$ curl -s -X POST -H 'Content-Type: application/xml' \
    --data-binary @fixtures/rules/BR-CO-15/invalid.xml localhost:3000/api/validate \
  | jq -c '{ok,valid,ids:[.failures[].id]}'
{"ok":true,"valid":false,"ids":["BR-CO-15"]}

$ curl -s -X POST -H 'Content-Type: application/xml' \
    --data '<!DOCTYPE x [<!ENTITY a "b">]><x/>' localhost:3000/api/validate -w ' %{http_code}\n'
{"ok":false,"error":"Documents with a DOCTYPE or ENTITY declaration are not accepted."} 422
```

## `POST /api/draft` (Next.js, optional)

Body `{ "text": "..." }`, `Content-Type: application/json`, at most 2,000 source characters and 16 KiB encoded request. Requires `GROQ_API_KEY` and explicit `GROQ_PLAN=free`; the operator must independently verify account billing. Default model `openai/gpt-oss-20b`; `openai/gpt-oss-120b` is the only other accepted model. No paid-provider fallback.

Exactly one call requests at most 1,800 completion tokens with a 20-second timeout. Strict schemas reject unknown fields and AI-proposed VAT category/rate, totals, seller details and numbering. Every proposed scalar needs an exact source quote containing its value (or the supported unit word). This checks provenance, not contractual truth or semantic correctness.

Success: `{ ok: true, patch, evidence: [{field,quote}], usage: {mode:"live",model,calls:1,promptTokens,completionTokens} }`. Usage is actual provider reporting or null when unavailable. Responses are no-store. The UI stages the proposal; it never applies automatically.

Statuses: 400 malformed/empty input; 413 oversized input; 415 wrong media type; 422 schema/evidence failure; 429 app/provider free-quota limit with Retry-After; 502 incomplete/unreadable/unavailable provider response; 503 missing free-runtime configuration or unsupported model; 504 provider timeout. Errors do not expose provider response details or change the draft.

Per-instance caps: one request/client/minute, two site requests/minute, 75 site requests/rolling day. They reset on restart and are not distributed; provider quotas still apply. The app does not intentionally log/persist source or provider responses. Host/provider policies are separate.

The keyless synthetic sample is local UI data, not an API/model response. Manual editing and the standalone validator remain available without inference. Final export is gated in the browser by current official validation and explicit human approval; this is not an authenticated approval API.

## Account API (Go, optional)

Saved invoices for signed-in users: `GET /healthz`, `GET|POST /v1/invoices`,
`GET|DELETE /v1/invoices/{id}`, `DELETE /v1/me/data`. All `/v1` routes need a Clerk session token.
Full reference, safety rules and run instructions: [backend/README.md](../backend/README.md).
