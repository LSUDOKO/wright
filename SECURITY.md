# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through
[GitHub Security Advisories](https://github.com/LSUDOKO/wright/security/advisories/new).
Do not open a public issue. You will get an answer within 7 days.

## Scope and design

- The server is stateless: uploaded XML is validated in memory and never stored or logged.
- XML input is capped at 2 MB, and any `DOCTYPE`/`ENTITY` declaration is rejected before parsing
  (prevents XXE and entity-expansion attacks).
- Strict security headers (CSP, `frame-ancestors 'none'`, `nosniff`, HSTS) on every response.
- No accounts, cookies, secrets or third-party scripts in the browser.
- Dependencies are watched by Dependabot and CodeQL.

Invoicewright does not send invoices over the Peppol network and is not a certified access point.
