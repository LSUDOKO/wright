# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through
[GitHub Security Advisories](https://github.com/LSUDOKO/wright/security/advisories/new).
Do not open a public issue. You will get an answer within 7 days.

## Scope and design

- Validation is stateless: uploaded XML is validated in memory and never stored or logged.
- "Fill with AI" (only when `GROQ_API_KEY` is set) sends the description the user types to Groq and
  nothing else. The answer is schema-checked; it cannot change the seller, totals or VAT amounts.
- Optional accounts: when a deployment enables them, a signed-in user can save invoices through the
  Go API (`backend/`). It verifies Clerk session JWTs (signature via JWKS, expiry, and an `azp`
  allow-list) and scopes every SQL statement by the user id, so another user's invoice id returns 404. Users can delete one invoice or all their data (`DELETE /v1/me/data`). Secrets stay in
  environment variables (`.env*` is gitignored).
- XML input is capped at 2 MB, and any `DOCTYPE`/`ENTITY` declaration is rejected before parsing
  (prevents XXE and entity-expansion attacks).
- Strict security headers (CSP, `frame-ancestors 'none'`, `nosniff`, HSTS) on every response.
- Without accounts enabled: no cookies, secrets or third-party scripts in the browser. With them,
  only Clerk's scripts are allowed, by an extended CSP that lists Clerk's hosts and the API origin.
- Sentry, when configured, collects no request bodies, headers, cookies, query strings or user info.
- Dependencies are watched by Dependabot and CodeQL.

Invoicewright does not send invoices over the Peppol network and is not a certified access point.
