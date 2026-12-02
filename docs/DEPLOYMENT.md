# Deployment

## Web app (Vercel)

The Next.js app is deployed on Vercel at <https://invoicewright.vercel.app>. The build downloads
the pinned validation artifacts (SHA-256 checked) and compiles them, so no rule file is committed.

```bash
vercel deploy --prod      # run by the maintainer; the build runs `pnpm build`
```

Optional environment variables (Vercel project settings):

| Variable                            | Effect                                            |
| ----------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Turns on sign-in                                  |
| `NEXT_PUBLIC_API_URL`               | Where the Go API runs; turns on "Save"            |
| `NEXT_PUBLIC_SENTRY_DSN`            | Error monitoring in the browser and server        |
| `SENTRY_AUTH_TOKEN`                 | Source map upload at build time                   |
| `GROQ_API_KEY`                      | Turns on "Fill with AI" on `/new`                 |
| `GROQ_MODEL`                        | Groq model id (default `llama-3.3-70b-versatile`) |

Without them the app is anonymous and stateless, which is the default.

## Account API (Go, optional)

A container from `backend/Dockerfile`, with `DATABASE_URL` (Neon), `CLERK_JWT_KEY` or
`CLERK_SECRET_KEY`, `ALLOWED_ORIGINS` and an optional `SENTRY_DSN`. The schema is applied at
startup. The account flow was verified locally against Neon and a Clerk development instance
(PR #56); deploying the API to production is a maintainer step.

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
