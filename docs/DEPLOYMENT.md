# Deployment

## Web app (Vercel)

The Next.js app is deployed on Vercel at <https://invoicewright.vercel.app>. The build downloads
the pinned validation artifacts (SHA-256 checked) and compiles them, so no rule file is committed.

```bash
vercel deploy --prod      # run by the maintainer; the build runs `pnpm build`
```

Optional environment variables (Vercel project settings):

| Variable                            | Effect                                        |
| ----------------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Turns on sign-in                              |
| `NEXT_PUBLIC_API_URL`               | Where the Go API runs; turns on "Save"        |
| `NEXT_PUBLIC_SENTRY_DSN`            | Error monitoring in the browser and server    |
| `SENTRY_AUTH_TOKEN`                 | Source map upload at build time               |
| `GROQ_API_KEY`                      | Turns on "Fill with AI" on `/new`             |
| `GROQ_MODEL`                        | Groq model id (default `openai/gpt-oss-120b`) |

Without them the app is anonymous and stateless, which is the default.

## Account API (Go, optional): AWS Lambda

Production runs the Go API on **AWS Lambda** in `us-east-1`, the same region as the Neon
database: arm64, `provided.al2023`, 256 MB, behind a public Lambda function URL. `main.go` stays a
plain `net/http` server; the [AWS Lambda Web Adapter](https://github.com/awslabs/aws-lambda-web-adapter)
layer runs as a Lambda extension and forwards each invocation to it on port 8080.

```bash
export DATABASE_URL=...  CLERK_JWT_KEY=...          # or CLERK_SECRET_KEY; never committed
export ALLOWED_ORIGINS=https://invoicewright.vercel.app
export SENTRY_DSN=...                               # optional
backend/deploy/aws-lambda.sh      # creates or updates everything
```

Settings are merged onto the deployed function: an exported variable replaces that one value, one
exported empty (`SENTRY_DSN=`) is removed, and every variable left unset keeps its current value,
so rotating one secret never drops another. Exporting only one Clerk key replaces the other,
because the API prefers `CLERK_JWT_KEY` when both are set. The code upload and the settings update
both carry the function's revision ID, so a second deploy running at the same time fails instead of
overwriting the first. `DATABASE_URL`, `ALLOWED_ORIGINS` and a Clerk key are all needed only on the
first deploy; with nothing exported, a run uploads new code and rewrites the role, layer, memory,
timeout and environment with their intended values, so drift in any of them is corrected.

| Setting         | Value                                                                    |
| --------------- | ------------------------------------------------------------------------ |
| Function        | `invoicewright-api`, arm64, `provided.al2023`, 256 MB, 15 s timeout      |
| Concurrency     | Reserved 10: at most 40 pooled connections to Neon, and a cost cap       |
| Entry point     | Function URL, auth `NONE`: the API verifies the Clerk session JWT itself |
| CORS            | Answered by the API for `ALLOWED_ORIGINS` only                           |
| Readiness       | Web Adapter waits for `GET /healthz`, which pings Neon                   |
| Logs            | CloudWatch `/aws/lambda/invoicewright-api`, 14-day retention             |
| Web app setting | `NEXT_PUBLIC_API_URL` on Vercel = the function URL                       |

Every run is idempotent, so a run that failed halfway is fixed by running it again. It ends by
calling `/healthz` and fails unless it gets `200`. Checked after deploy: `GET /healthz` returns
`200 {"status":"ok"}` from Lambda (database reached), `GET /v1/invoices` without a token returns
`401`, and a preflight from the production origin gets
`Access-Control-Allow-Origin: https://invoicewright.vercel.app`.

The same server also runs as a container from `backend/Dockerfile`, for local use or another host:

```bash
cd backend
docker build -t invoicewright-api .
docker run -p 8080:8080 --env-file .env.local invoicewright-api
```

## Monitoring

Checkly runs synthetic checks against production every 30 minutes (`checkly.config.ts`,
`__checks__/validate-invoice.check.ts`). Evidence: [docs/evidence/day-20.md](evidence/day-20.md).

## Secrets

Secrets live only in the hosting provider's settings and local `.env.local` files, which are
gitignored. GitGuardian scans every pull request.
