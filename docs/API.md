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

"Fill with AI": body `{ "text": "..." }` (at most 2,000 characters). The text is sent to Groq, and
the answer is checked against a schema (`src/ai/draft.ts`) before it is returned as
`{ ok: true, patch }`. The patch can hold the currency, buyer, lines, due date and note; never the
seller, totals or VAT amounts. Off (503) unless `GROQ_API_KEY` is set. Other statuses: 400 empty,
413 too long, 422 the answer did not fit, 429 more than 10 requests a minute, 502/504 Groq failed.
Nothing is stored or logged.

## Account API (Go, optional)

Saved invoices for signed-in users: `GET /healthz`, `GET|POST /v1/invoices`,
`GET|DELETE /v1/invoices/{id}`, `DELETE /v1/me/data`. All `/v1` routes need a Clerk session token.
Full reference, safety rules and run instructions: [backend/README.md](../backend/README.md).
