# What needs the maintainer (human)

Items the agent cannot or must not do. Most important first.

## Must do

1. **Review the `src/tax/**` PR that was merged under the one-time pre-authorisation**
   (see docs/OVERNIGHT_PROMPT.md). Check the VAT category rules against the rule texts quoted in the PR.
2. **Add the `ANTHROPIC_API_KEY` repository secret** so the label-triggered agent workflow can run:
   GitHub → Settings → Secrets and variables → Actions → New repository secret.
3. **Post the Discussion replies and the social post** from `docs/evidence/day-NN.md` yourself.

4. **Connect Vercel to GitHub.** `vercel git connect` failed (the Vercel GitHub app has no access
   to LSUDOKO/wright), so there are no PR previews and no deploy on merge. Install the Vercel
   GitHub app for this repo (Vercel dashboard → project `invoicewright` → Settings → Git).
   Until then production is deployed by hand with `vercel deploy --prod` from a merged `main`.
5. **Qodo finding 0272d724 on PR #2** ("CEN-only fixtures fail the oracle gate"): kept on
   purpose. A fixture the KoSIT oracle cannot judge (no Peppol scenario) proves nothing about
   agreement, so it must fail. Dismiss it as `intentional` if you agree.

6. **Qodo finding 04fac1b2 on PR #2** ("aggregate ci can pass while tax-guard fails"): a job
   cannot `needs:` a job in another workflow. `tax-guard` is enforced as its own required status
   check instead. It was taken out of branch protection only so PR #2 (which puts the
   `pull_request_target` version on `main`) can merge, and is restored right after. Dismiss as
   `intentional` if you agree.

7. **Local Qodo review (op 3d26823e) findings kept on purpose:** 350899b7 (`<!DOCTYPE` inside
   a comment is rejected: stripping comments first would let `<![CDATA[<!--]]><!DOCTYPE …>`
   slip through, so the filter stays conservative) and 632aa3f9 (says `before`/`after` are
   missing from the `synchronize` payload; GitHub documents both for `pull_request` and
   `pull_request_target` synchronize events). Confirm or overrule.

## Review my defaults

- [ADR 0001](factory/decisions/0001-two-layer-validation.md) — two validation layers, pinned to Peppol 3.0.21.
- [ADR 0002](factory/decisions/0002-validation-artifacts-licensing.md) — artifacts downloaded, not committed.
  Optional: ask OpenPeppol to confirm the licence terms.

## Low findings and follow-ups

(added as PRs are reviewed)
