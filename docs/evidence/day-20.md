# Day 20: monitor your factory's output

**Status: DONE (2026-12-02).** The checks are deployed to Checkly against production, a test session passed, a scheduled run passed, and a deliberate failure sent an alert. The earlier PARTIAL text below is kept as history.

Challenge text: Discussion #22 (`.cache/challenges/d22.md`).

## Capability and environment

- Environment: **production**, <https://invoicewright.vercel.app> (deployed by hand from `main`;
  it may lag `main`, see `docs/HUMAN_TODO.md` item 4).
- Capability: `POST /api/validate` runs the official EN 16931 + Peppol BIS 3.0.21 rules and tells
  an exact VAT total apart from one that is one cent off.
- Why not "create a known invoice" (as first planned in `docs/BUILD_PROMPT.md`): production has no
  invoice-building endpoint yet (the editor is in open PR #18), so the monitor uses the builder's
  committed output instead.

## The checks (as code)

- [`checkly.config.ts`](../../checkly.config.ts): project `invoicewright-monitoring`, every 30 min,
  location `eu-west-1`, `checkMatch: "__checks__/**/*.check.ts"`.
- [`__checks__/validate-invoice.check.ts`](../../__checks__/validate-invoice.check.ts), two API checks:
  1. **"Validator accepts the known invoice (total VAT 138.61)"**: POSTs
     `fixtures/rules/BR-CO-14/valid.xml` (synthetic; total VAT 138.61 over four breakdown rows
     S 21 %, S 6 %, Z, E). Asserts HTTP 200, `$.ok == true`, `$.valid == true`,
     `$.documentType == "Invoice"`.
  2. **"Validator rejects total VAT 138.62 with BR-CO-14"**: POSTs
     `fixtures/rules/BR-CO-14/invalid.xml` (same invoice, total VAT one cent high). Asserts HTTP 200,
     `$.ok == true`, `$.valid == false`, and the body contains `"id":"BR-CO-14"`.
  - The API does not echo amounts back, so the exact VAT total is asserted through this pair, and a
    guard in the check file throws at `checkly test`/`deploy` time unless the fixtures still carry
    138.61 and 138.62.
  - Alerts: email to `CHECKLY_ALERT_EMAIL` if set when deploying (the address is not committed);
    without it no alert channel is attached.
- No test data is created; both requests are read-only (the server is stateless).
- `checkly@10.5.0` added as a devDependency (Node >= 22.13; CI uses Node 22). `pnpm typecheck`
  type-checks both files.

## Verification that was possible without a login

Production, the exact requests the checks send (2026-12-01T23:13:46Z):

```
$ curl -sS -X POST -H 'Content-Type: application/xml' --data-binary @fixtures/rules/BR-CO-14/valid.xml https://invoicewright.vercel.app/api/validate
{"ok":true,"valid":true,"documentType":"Invoice","failures":[],"ruleSets":["CEN EN 16931 UBL (Peppol BIS 3.0.21 bundle)","Peppol BIS Billing 3.0.21"],"scope":"...","durationMs":901}
HTTP 200 2.914521s

$ curl ... --data-binary @fixtures/rules/BR-CO-14/invalid.xml ...
{"ok":true,"valid":false,"documentType":"Invoice","failures":[{"id":"BR-CO-15","severity":"error",...},{"id":"BR-CO-14","severity":"error","message":"Invoice total VAT amount (BT-110) = Σ VAT category tax amount (BT-117).","location":"/Invoice/TaxTotal","layer":"EN16931"}],...}
HTTP 200 1.059772s
```

Loading the files with jiti (the loader the Checkly CLI uses), outside a Checkly session:

```
loaded checkly.config.ts {"activated":true,"muted":false,"frequency":{"frequency":30},"locations":["eu-west-1"],"tags":["invoicewright","production"],"checkMatch":"__checks__/**/*.check.ts"}
ERR __checks__/validate-invoice.check.ts Unable to create a construct 'ApiCheck' outside a Checkly CLI project.
```

The second line is expected outside the CLI: the fixture reads and the 138.61/138.62 guard run
before the first `ApiCheck`, so they passed; the constructs themselves are only checked by
`npx checkly validate`/`test`, which asked for a login:

```
$ pnpm exec checkly validate
{"status":"action_required","reason":"login_required", ... "next":[{"command":"npx checkly login --wait", ...}]}
```

## Human steps

1. `npx checkly login` (free Hobby plan is enough).
2. From the repo root: `npx checkly test --record` → both checks must pass. Save the output.
3. `CHECKLY_ALERT_EMAIL=<an address you read> npx checkly deploy` → schedule (every 30 min).
   Wait for one **scheduled** run to pass; screenshot it with its timestamp. Set
   `CHECKLY_ALERT_EMAIL` on **every** `checkly deploy`: a deploy without it drops the channel,
   because the CLI project owns that resource.
4. Controlled failure, without touching the app: in the Checkly UI, duplicate check 1 as a
   temporary check whose assertion is `$.valid == false` (deliberately unmet), same alert channel.
   Before running it, confirm in the UI that the copy is subscribed to the same email channel.
   Run it, save the alert email, then delete the temporary check. Do not commit it under
   `__checks__/` (it would be deployed and alert forever).
5. Confirm the real checks are passing again; fill the reply.
6. Optional: open a PR with this branch so Qodo reviews the check-as-code.

## First response if the alert fires

1. Which check failed. Check 1 failing while check 2 passes means valid invoices are rejected (or
   the endpoint is down); check 2 failing means BR-CO-14 is no longer detected. Both failing with
   503 means the validator worker or the artifacts did not load.
2. Vercel runtime logs for `/api/validate` ("validation failed" is logged by the route), then the
   latest production deployment and what changed in it (artifacts lock, saxon-js, `src/validate`).
3. Re-run the same fixture locally with the `validate-invoice` skill to tell a code regression from
   a deployment problem.

## Discussion reply

```markdown
## Monitor setup

Capability monitored: POST /api/validate tells an exact VAT total (138.61) apart from one cent off (138.62) using the official EN 16931 + Peppol BIS 3.0.21 rules
Deployed environment (production, or clearly labeled staging/preview/nonproduction): production, https://invoicewright.vercel.app
Monitoring tool: Checkly (checks as code, CLI constructs)
Schedule and alert destination: every 30 min from eu-west-1; email (address set at deploy time, not committed). INCOMPLETE: not deployed yet
Assertion checked (meaningful API response or browser journey): valid.xml: 200, ok=true, valid=true, documentType=Invoice. invalid.xml (total VAT +0.01): 200, ok=true, valid=false, body contains "id":"BR-CO-14"
Check script or redacted config: https://github.com/LSUDOKO/wright/blob/docs/evidence-days-11-20/__checks__/validate-invoice.check.ts and checkly.config.ts
Test identity/data and cleanup approach (if applicable): synthetic committed fixtures; read-only requests; nothing to clean up

## Scheduled pass and controlled failure

Successful scheduled execution evidence (timestamp, status, screenshot or redacted output): INCOMPLETE (manual curl of the same requests at 2026-12-01T23:13:46Z returned the asserted values; not a Checkly run)
Controlled failure method (for example, a temporary monitor with a deliberately unmet assertion): planned: temporary copy of check 1 asserting valid == false
Actual failure notification evidence (timestamp, destination, screenshot or redacted message): INCOMPLETE
Restoration state (temporary monitor disabled/removed, real monitor passing, test data cleaned up): INCOMPLETE

## First response and notes

What I would investigate first when this alert fires, and why: which of the two checks failed (accepting valid vs detecting BR-CO-14), then Vercel runtime logs for /api/validate and the latest production deploy (artifacts lock, saxon-js, src/validate), then the same fixture locally with the validate-invoice skill to separate code from deployment
Optional: updated factory diagram or Qodo-reviewed PR for check-as-code: INCOMPLETE (no PR yet)
If blocked: exact stopping point and missing deployment, access, or tool prerequisite: `npx checkly validate` stops at login_required; Checkly login, deploy, scheduled run and alert test are mine to do
```

## Update 2026-12-02: deployed, scheduled, alert tested

1. **Test session** (`npx checkly test --record`, commit `fc82ab4`, eu-west-1): both checks passed. "Validator accepts the known invoice (total VAT 138.61)" 2.78 s; "Validator rejects total VAT 138.62 with BR-CO-14" 2.48 s.
   ![Checkly test session](img/day-20-checkly-test-session.jpg)
2. **Deploy:** `npx checkly deploy --force` → `Successfully deployed project "Invoicewright"`. Both checks run every 30 minutes from eu-west-1. The alert channel is an email address passed as `CHECKLY_ALERT_EMAIL` at deploy time; it is not committed.
3. **Scheduled run:** the BR-CO-14 rejection check shows a passing scheduled run (100 % availability, 1.07 s) on the Monitors page.
4. **Alert test:** a temporary check `ALERT TEST: expects valid == true for the one-cent-off invoice (must fail)` was deployed at 07:50 UTC with the wrong expectation. Checkly's event log shows it "failed at location Ireland", HTTP 200, 278 ms, **"Sent 1 notifications"** (13:22 local). The temporary check was then deleted and the project redeployed with only the two real checks.
   ![Checkly monitors with the failing alert test](img/day-20-checkly-monitors.jpg)
   ![Checkly event: alert sent](img/day-20-checkly-alert-sent.jpg)

Not verified here: the alert email in the inbox (the agent has no read access to it). The Checkly event log is the evidence that the notification was sent.
