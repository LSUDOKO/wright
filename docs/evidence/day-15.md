# Day 15: show your factory

**Status: DONE (2026-12-03): published on X, link at the end.** Earlier status: the post below was a draft. Publishing it on a public account,
tagging Qodo, and posting the link to the Discussion are the maintainer's steps; the agent does not
post to social media.

Challenge text: Discussion #17 (`.cache/challenges/d17.md`).

## Facts the post relies on (all checked)

- Ticket [#10](https://github.com/LSUDOKO/wright/issues/10) lists the acceptance criteria as
  official rule IDs (BR-CO-10 … BR-CO-17, PEPPOL-EN16931-R120).
- PR [#14](https://github.com/LSUDOKO/wright/pull/14): local `qodo review` plus hosted Qodo review
  over several heads; the session read with `qodo read pr-review-session findings` has 16 findings
  (3 action required, 12 remediation recommended, 1 informational), all with attribution
  `implemented`.
- The Qodo catch used in the post, finding `c63157cd` "Credit notes with a due date but no IBAN fail
  validation": the builder wrote payment means code 30 (credit transfer) without the payee account,
  which BR-61 rejects. The pre-fix output is kept as the fixture `fixtures/rules/BR-61/invalid.xml`,
  and both validator layers reject it (`pnpm oracle`: `app=[BR-61] oracle=[BR-61]`). CI was green
  on the reviewed commit `1311ddd` (<https://github.com/LSUDOKO/wright/actions/runs/46759349372>),
  so the tests passed while the bug was there.
- The lesson: Qodo finding `86e60620` cited BR-CO-25, which is not in the Peppol BIS 3.0.21 bundle
  our validator runs (`grep -c BR-CO-25` = 0 in both XSLTs). The reviewer can be wrong; the
  official validator decides.
- What is still planned, not running: the label-triggered agent workflow is in open PR
  [#20](https://github.com/LSUDOKO/wright/pull/20) and needs the `ANTHROPIC_API_KEY` secret; no
  Vercel previews per PR yet; the first `src/tax` PR's `tax-approved` label was added by the agent
  under a one-time pre-authorisation (disclosed on the PR), later ones need a human.

## Draft post (LinkedIn; tag Qodo with @Qodo when publishing)

> I'm building Invoicewright for the @Qodo Software Factory Hackathon: a web app that makes
> EN 16931 / Peppol e-invoices (UBL XML + PDF) for freelancers.
>
> The more interesting part is the factory that builds it, "the Wrightshop":
>
> 1. Ticket: every GitHub issue states its acceptance criteria as official business-rule IDs
>    (BR-CO-14: total VAT = sum of the VAT breakdown, and so on).
> 2. Implementation: Claude Code works on one branch per ticket, under AGENTS.md rules: integer
>    money, rounding in exactly one file, cite the rule ID in the code.
> 3. Verification: unit + property tests, then the official validation artifacts run twice, in
>    the app (SaxonJS) and in CI (the KoSIT reference validator). CI fails if the two disagree.
> 4. Review: local Qodo review before the PR, Qodo review on every head after. The gate: no valid
>    High/Medium findings left; Low ones go to me.
> 5. Me: I decide on Low findings, on anything that touches the tax code (a CI guard blocks it
>    until a human approves), and on merging.
>
> One catch: Qodo found that a credit note with a due date but no IBAN declared "credit transfer"
> without a payment account. Our tests passed; the official rule BR-61 rejects it. That broken
> output is now a permanent fixture both validators must reject.
>
> One lesson: the reviewer can be wrong too. Another Qodo finding cited BR-CO-25, which is not in
> the Peppol 3.0.21 rule bundle we target. So the judge is the official validator, not the agent
> and not the reviewer.
>
> Still planned: the label-triggered agent workflow (open PR), preview deploys, and monitoring.
>
> Repo: https://github.com/LSUDOKO/wright · App: https://invoicewright.vercel.app
> Synthetic data only. Not legal or tax advice.
>
> #QodoHackathon #AIagents #einvoicing #Peppol

X/Twitter variant (tag @QodoAI):

> Building an e-invoice app with an agent "factory" for the @QodoAI hackathon. Tickets = official
> rule IDs; done = the official EN 16931/Peppol validator agrees, twice. Qodo caught a credit note
> that said "credit transfer" with no account (BR-61); lesson: it also cited a rule outside our
> bundle, so the validator is the judge. https://github.com/LSUDOKO/wright

## Human steps

1. Publish one of the drafts publicly on LinkedIn (mention Qodo) or X (tag @QodoAI). Optional
   image: the approval diagram from `docs/evidence/day-14.md` or the factory diagram once it lands.
2. Paste the public URL into the reply below and post it in Discussion #17.

## Discussion reply

```markdown
Platform (LinkedIn, X/Twitter, or Instagram): INCOMPLETE (LinkedIn planned)
Public post URL: INCOMPLETE, not published yet
One-line summary (optional): Invoicewright's agent factory: tickets are official e-invoice rule IDs, Qodo reviews every head, and the official EN 16931/Peppol validator is the judge.
```

## Update 2026-12-03: published

Published by the maintainer on X at 2026-12-03 04:44 UTC, tagging @QodoAI:
<https://x.com/_arpit1/status/2128349637774123420>. It is a single post (a shorter form of the X
variant above) with the demo video attached and links to the video and the repository; it names the
factory path (one official rule per ticket, Claude Code builds, CI runs the official validator twice,
Qodo reviews, a human merges) and the BR-61 credit-note catch. The link was posted in Discussion #17:
<https://github.com/qodo-hackathon/software-factory-hackathon/discussions/17#discussioncomment-20099030>.
