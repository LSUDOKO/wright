# Invoicewright account API (Go)

Saved invoices for signed-in users. Go 1.27, standard-library `net/http`, Postgres (Neon) via
pgx, Clerk session verification, Sentry. The anonymous web app works without it.

## What it owns, and what it does not

| Concern                                  | Where                                            |
| ---------------------------------------- | ------------------------------------------------ |
| UBL building, VAT/tax math, totals       | Next.js app, `src/ubl`, `src/tax` (guarded path) |
| Official validation (Schematron, KoSIT)  | Next.js app, `src/validate`, `pnpm oracle`       |
| Accounts, saved invoices, delete my data | **this service**                                 |

This service never computes tax or money. It stores `payableMinor` (an integer count of minor
units, rule 1) as the web app computed it. Tax changes therefore stay behind the human
`tax-approved` gate on `src/tax/**`.

## Endpoints

All `/v1` routes need `Authorization: Bearer <Clerk session token>`. The token's `azp` must be one
of `ALLOWED_ORIGINS`.

| Method and path            | Result                                                                  |
| -------------------------- | ----------------------------------------------------------------------- |
| `GET /healthz`             | `200 {"status":"ok"}` when the database answers                         |
| `GET /v1/invoices`         | The caller's invoices, newest first (max 200), no XML, error count only |
| `POST /v1/invoices`        | Save one: `number, kind, currency, payableMinor, xml, verdict`          |
| `GET /v1/invoices/{id}`    | One invoice with its XML                                                |
| `DELETE /v1/invoices/{id}` | Delete one                                                              |
| `DELETE /v1/me/data`       | Delete everything the caller saved                                      |

## Safety rules

- **Every query is scoped by the Clerk user id** (`WHERE user_id = $1 AND id = $2`). Someone
  else's id returns 404, so ids leak nothing.
- **Rule 6, a verdict belongs to its document.** The server hashes the XML (SHA-256). A
  `verdict` whose `xmlSha256` differs is rejected with 422, so a PASS for other XML is never
  stored.
- Request bodies are capped at 2 MiB and XML at 1 MiB. Unknown JSON fields are rejected.
  Server-side causes are logged and sent to Sentry, never to the client. Sentry runs with
  `SendDefaultPII: false`.

## Run

```bash
cp .env.example .env.local      # fill in DATABASE_URL and CLERK_JWT_KEY (or CLERK_SECRET_KEY) (never commit)
set -a; . ./.env.local; set +a
go run .                        # http://localhost:8080/healthz
go test -race ./...             # handler tests; add TEST_DATABASE_URL to also test Postgres
docker build -t invoicewright-api . && docker run -p 8080:8080 --env-file .env.local invoicewright-api
```

Production runs on AWS Lambda (arm64) behind a function URL; `deploy/aws-lambda.sh` builds and
deploys it. See [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md#account-api-go-optional-aws-lambda).

The schema (`schema.sql`) is applied idempotently at startup. CI runs `gofmt`, `go vet` and the
tests against a real `postgres:17` service.
