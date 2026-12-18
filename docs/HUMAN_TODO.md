# HETIC submission: maintainer checklist

These are external checks and decisions, not completed actions. Local changes do not publish the app or submit a Devpost entry. See [README](../README.md), [Testing](TESTING.md) and [Deployment](DEPLOYMENT.md).

## Required before submitting

1. **Confirm eligibility.** Every teammate must meet the higher-education student and age requirements; the team must have 2–4 members. Declare reused components and verify the permitted development period with the organizer if uncertain.
2. **Verify genuine free inference.** Create a private `.env.local` with `GROQ_API_KEY`, `GROQ_PLAN=free` and an allow-listed `GROQ_MODEL`. Confirm the account really uses the Free plan without paid credits. Restart/rebuild, run a complete extraction and inspect actual model/usage. The labeled sample makes zero model calls and is not live-inference evidence.
3. **Review the invoice as a founder.** Challenge the cited proposal, choose VAT from your own records/adviser, correct identifiers and terms, validate, approve, and download XML/PDF/review evidence. Demonstrate rejection and an edit that relocks export. Use synthetic data for all public evidence.
4. **Publish and verify the changed app, or supply a tested no-cost local environment.** The existing production URL is not updated by local changes. Test `/`, `/new`, `/validate`, model failure, validation failure and export gates in the actual judge environment. Keep it available during judging.
5. **Record a new video of at most three minutes.** Follow [VIDEO.md](VIDEO.md), show a complete genuine free-model run and meaningful human intervention, then upload to YouTube/Vimeo. An old longer video or keyless fixture cannot stand in for that run.
6. **Complete the English Devpost page.** Include the problem, full workflow, public source/setup, architecture, AI Disclosure Statement, Time-Saved Report, Human Judgment and Responsible AI. State plans/models/calls/tokens honestly; unknown build-tool usage must remain unknown.
7. **Measure time saved where feasible.** Use matched work orders and include model wait, review, corrections, failures and final export. The README's 15-to-10-minute estimate is a hypothesis, not measured evidence.
8. **Review release hygiene and submit explicitly.** Check the full history and current diff for secrets, verify licenses, cold-start the submitted revision, and click Submit rather than saving a draft. No commit, push, deployment, upload or submission is implicit in this checklist.

The formal deadline is December 18, 2026 at 17:00 CET (21:30 IST). A later organizer update/live schedule gives 23:00 CET (03:30 IST December 19). Aim for the earlier deadline.

## Product limitations requiring maintainer judgment

- Existing review records identify a VAT rounding concern for currencies without minor units, including JPY, against BR-CO-17. It has not been fixed in this adaptation. Do not claim all-currency tax correctness; use the tested EUR example for the demonstration. Changes under `src/tax/**` require human approval under AGENTS.md.
- The existing protected tax implementation and validation-artifact licensing decisions still need appropriate human review. Current passing fixtures do not constitute legal or tax certification.
- Approval/evidence is browser-local, not an authenticated or tamper-proof audit service. Do not use it as regulatory sign-off.
- Runtime validation checks pinned business rules, not XSD or every jurisdiction's requirements. More complex VAT cases, allowances, prepayments and external sending are outside this submission.
- Free-plan attestation and per-instance request limits do not prove account billing or provide distributed abuse protection. Verify provider quota and deployment behavior before sharing a public live route.

Historical development/review records remain in Git history and `docs/evidence/`; they are provenance, not HETIC deliverables or proof that the current deployment has been verified. Optional account services and developer coding-agent integrations are not required for the founder runtime.
