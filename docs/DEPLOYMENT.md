# Deploying the HETIC founder workflow

## Local no-cost test environment

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

The build downloads pinned rule artifacts and compiles the validator. Open `http://localhost:3000/new`. The manual editor and labeled synthetic proposal need no account/key; a genuine agent run needs a verified Groq Free-plan key. Create private `.env.local` before building:

```dotenv
GROQ_API_KEY=your_free_plan_key
GROQ_PLAN=free
GROQ_MODEL=openai/gpt-oss-20b
```

Restart/rebuild after changing environment configuration. The live button's availability is decided by server configuration. `GROQ_PLAN=free` is an operator declaration, not provider billing verification. Allowed models are `openai/gpt-oss-20b` and `openai/gpt-oss-120b`; confirm actual free availability and quotas. Never upgrade runtime to paid credits or silently switch providers.

## Hosted deployment

The existing project URL is `https://invoicewright.vercel.app`; local edits do not update it. The maintainer must publish the changed source with the configured free runtime, then independently test the full workflow. Use hosting that meets your own account/provider terms; free-model availability does not imply universally free hosting.

The existing Next.js configuration traces compiled SEFs into `/api/validate` and externalizes SaxonJS. Verify those files, worker behavior and validation timeouts on the actual host. Build success or HTTP 200 for the homepage does not prove live model/validator operation.

### Release checks

- Run lint, types, formatting, unit/property tests, production build and browser tests.
- Confirm the provider account really is Free, keys are server-only and no secret is in Git history/screenshots.
- Run genuine extraction on synthetic data; inspect the model and usage.
- Reject a proposal and confirm the draft stays unchanged.
- Apply with human-supplied VAT; validate, approve and download XML/PDF/evidence.
- Change the draft/source and verify exports lock; test quota/validator outages.
- Keep a no-cost test route available through the judging period.
- Review the operator's privacy obligations and host logs before processing confidential inputs.

Request caps are intentionally conservative but per-process/per-instance, not distributed. Serverless replicas/restarts can reset them. The free provider's account quota is the final limit; 429 and timeout responses are shown without exposing provider error text. For production at larger scale, independent distributed abuse protection is needed before opening unrestricted public traffic.

## Optional services

Clerk/Go/Postgres account saving and Sentry are outside the standalone founder demo. Keep them off unless independently configured and verified. Existing account-backend instructions remain in [backend/README.md](../backend/README.md); no backend or infrastructure change is required here.

Deployments, video uploads and Devpost submissions are separate external actions, not performed by installation or a local build.
