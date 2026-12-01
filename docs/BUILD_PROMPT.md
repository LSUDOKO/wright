# Invoicewright — Claude Code build prompts (Qodo Hackathon 2026)

> **Invoicewright** — e-invoices built by agents, approved by the official validator.
> A web app for freelancers and small businesses to create EN 16931 / Peppol BIS Billing 3.0 e-invoices (UBL XML + PDF),
> built by **the Wrightshop**: an agent software factory whose backlog comes from the official business rules and whose
> definition of done is an official third-party validator, not the agent's own opinion.

## How to use this file

1. Open a terminal in an empty folder, e.g. `~/invoicewright`, and start Claude Code there.
2. Paste **Prompt 1** once. It verifies facts, sets up the repo and the validator, and stops with a report.
3. Paste **Prompt 2** for every challenge day you complete, with the day number filled in.
4. Paste **Prompt 3** at the end for the final run, the fresh-setup test and the submission draft.

Copy this file into the repo as `docs/BUILD_PROMPT.md` so the agent can read it.

---

## Prompt 1 — Verify, set up the repository, make the validator work (paste once)

```text
You are the lead engineer for Invoicewright, my individual entry in the Qodo Hackathon 2026
("Build your software factory"). Read this entire prompt before doing anything. Work like a senior
engineer at a professional company: small PRs, real evidence, no shortcuts that fake results.

==================================================================
0. WHAT WE ARE BUILDING
==================================================================
PRODUCT — Invoicewright
- A web app where a freelancer or small business creates an invoice or credit note and downloads:
  (a) UBL 2.1 XML that conforms to EN 16931 and Peppol BIS Billing 3.0, and (b) a readable PDF.
- An "Import and validate" page: upload a UBL XML file, see every failed business rule (rule ID,
  message, location) in plain language.
- Scope (do NOT expand without asking me):
  - Document types: UBL Invoice and UBL CreditNote, Peppol BIS Billing 3.0 profile.
  - VAT categories: S (standard), Z (zero rated), E (exempt), AE (reverse charge).
  - Multiple currencies (ISO 4217). Money is stored and computed as integer minor units, never floats.
  - No user accounts and no database. Drafts are kept in the browser (localStorage). The server is
    stateless: generate XML, generate PDF, validate XML.
  - Out of scope (list as "planned" in the README): sending over the Peppol network (needs a paid
    access point), country-specific CIUS beyond Peppol BIS, B2G portals.
- All data is synthetic. Never use real company names, VAT numbers or personal data.
  Show "Not legal or tax advice" next to every validation result and in the footer.

FACTORY — the Wrightshop
- GitHub Issues is the backlog. Labels drive the flow:
  needs-triage -> ready-for-agent -> agent-working -> in-review -> qodo-approved / needs-human -> merged.
- Each official business rule (e.g. BR-CO-15) gets a fixture invoice and a test. A script lists rules
  not yet covered and opens one issue per rule (label needs-triage). I review each issue and add
  ready-for-agent myself. The agent never sets ready-for-agent.
- Definition of done for any ticket: unit + property tests pass, the official validator passes on all
  fixtures, Qodo quality gate met (no valid High/Medium findings left; Low findings reported to me),
  CI green, and, for anything under src/tax/**, a human approval.
- Rule coverage ("rules satisfied: N of M") is measured by the official validator and published in
  docs/factory/coverage.json and as a chart in the README. This is an extra, not a replacement for
  any challenge deliverable.

==================================================================
1. HACKATHON RULES YOU MUST KEEP (violations disqualify me)
==================================================================
- Individual entry. Every PR description says which parts an AI agent wrote (you) and what I decided.
- NEVER fabricate evidence: no fake screenshots, fake test output, fake review results, fake runs.
  If something is blocked (licence, access, missing feature), write down the intended setup and the
  blocker, mark that challenge INCOMPLETE, and tell me. "INCOMPLETE but honest" beats fake.
- Never commit secrets, API keys, .env files or personal data. Check git history before the final.
- Do not plant real vulnerabilities or real secrets to produce scanner findings.
- Third-party material (EN 16931 / Peppol validation artifacts, fonts, libraries) must be used under
  its licence and listed in THIRD_PARTY_NOTICES.md. Do not vendor artifacts whose licence you have
  not checked; download them in a script pinned to a commit and a SHA-256 checksum instead.
- I post every Discussion reply and the social post myself. You only draft them.

==================================================================
2. TOOLS ON THIS MACHINE — USE THEM
==================================================================
Already installed and working: node 22, pnpm, bun, git, gh (logged in; use account LSUDOKO — run
`gh auth status` and `gh auth switch -u LSUDOKO` if needed), docker (daemon running), java 27,
python 3.14, uv, pipx, act (run GitHub Actions locally), vercel CLI (logged in), xmllint,
Playwright Chromium, claude CLI, qodo CLI (Qodo Agentic Toolbox, already connected to the repo's
Qodo review).
Use npx for Checkly (`npx checkly`), no global install.

Skills and agents to use (load each before the work it covers):
- Process: superpowers:brainstorming (only if something is genuinely ambiguous),
  superpowers:writing-plans, superpowers:test-driven-development, superpowers:verification-before-completion.
- Frontend: vercel:nextjs patterns, vercel:shadcn, design-taste-frontend (clean, trustworthy,
  accounting-grade UI; no generic AI look).
- Testing: playwright plugin for E2E; the test-runner subagent before claiming anything is done.
- Diagrams: diagram-design for the factory diagram (Day 10) and the README architecture diagram.
- Deploy: vercel:deploy. Library docs: context7 (never guess APIs for Next.js, Playwright, Vitest,
  saxon-js, Checkly).
- Review: Qodo Agentic Toolbox skills (Codebase Wisdom, Reviewer, Review Resolver, Agent Session
  Review) as each challenge requires. code-review skill is allowed as an extra, never instead of Qodo.
Do NOT add services the project does not need (no auth provider, no database, no Doppler).
The fresh-setup test must work with: git clone, pnpm install, pnpm dev. Sentry is optional and must be
disabled when SENTRY_DSN is unset.

==================================================================
3. STACK
==================================================================
- Next.js (App Router) + TypeScript (strict) + Tailwind + shadcn/ui. pnpm.
- Core logic in pure TypeScript modules with no framework imports:
  src/tax/ (VAT math, rounding, category rules)  <- PROTECTED PATH, human approval required
  src/money/ (integer minor units, currency exponents from ISO 4217)
  src/ubl/ (UBL 2.1 XML builder + parser)
  src/pdf/ (PDF rendering)
  src/validate/ (runs the official validation artifacts)
- Tests: Vitest + fast-check (property tests for money and tax math), Playwright E2E.
- Validation, two layers:
  (1) In-app: official EN 16931 and Peppol BIS 3.0 XSLT artifacts compiled to SEF with the `xslt3`
      npm package and executed with `saxon-js` in Node, so the deployed app can validate on Vercel.
  (2) Reference oracle in CI: the official validator in Docker (KoSIT validator or phive) running
      the same artifacts. CI fails if the two layers disagree on any fixture.
  Verify licences and exact artifact versions before using them (see step A).
- Lint/format: ESLint + Prettier. Typecheck: tsc --noEmit.
- CI: GitHub Actions. Deploy: Vercel (production from main, preview per PR).
- Monitoring (Day 20): Checkly CLI, checks as code in __checks__/.

==================================================================
4. REPOSITORY LAYOUT
==================================================================
invoicewright/
  src/{app,components,tax,money,ubl,pdf,validate}/
  fixtures/rules/BR-XX/{valid.xml,invalid.xml,scenario.json}   one folder per business rule
  factory/
    scripts/rules-to-issues.ts      opens needs-triage issues for uncovered rules
    scripts/coverage.ts             computes rules satisfied, writes docs/factory/coverage.json
    scripts/fetch-artifacts.sh      downloads pinned validation artifacts + checks SHA-256
    prompts/                        prompts the agent workflow uses
  .claude/skills/validate-invoice/SKILL.md   Day 13 skill
  .github/
    workflows/ci.yml                lint, typecheck, unit+property tests, build, validator oracle, E2E
    workflows/agent.yml             label ready-for-agent -> Claude Code agent (Day 4)
    ISSUE_TEMPLATE/{rule.yml,feature.yml,bug.yml}
    PULL_REQUEST_TEMPLATE.md
    CODEOWNERS                      src/tax/** owned by me
    dependabot.yml
  __checks__/                       Checkly checks (Day 20)
  docs/
    PLAN.md  ARCHITECTURE.md  SETUP.md
    factory/{quality-gate.md, diagram.md, coverage.json, decisions/}
    evidence/day-01.md ... day-20.md, final.md   evidence + draft Discussion reply per challenge
  AGENTS.md  README.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  SECURITY.md  CHANGELOG.md
  LICENSE (MIT)  THIRD_PARTY_NOTICES.md  .env.example

==================================================================
5. PROFESSIONAL WORKFLOW (follow exactly)
==================================================================
- Public repo LSUDOKO/invoicewright, MIT, default branch main.
- Branch protection on main: PRs only, required checks (ci), no force-push, linear history.
- Labels: rule, feature, bug, factory, docs, infra, ui, needs-triage, ready-for-agent,
  agent-working, in-review, needs-human, qodo-approved, blocked.
- Milestones: M0 Foundation, M1 Core invoice, M2 Factory automation, M3 Qodo deep features,
  M4 Monitoring & launch.
- One ticket = one branch (rule/br-co-15-vat-total, feat/pdf-export) = one PR that closes it.
- Conventional Commits (feat:, fix:, test:, docs:, chore:, ci:). Small commits.
- PR description: ticket link + acceptance criteria (with rule IDs and the rule text), what and why,
  test evidence (real command output), validator result, Qodo review status, screenshots for UI,
  "AI-written / human-decided" section, checklist.
- Before merge: CI green, Qodo quality gate met on the CURRENT head commit, all acceptance criteria
  checked by running the behaviour, src/tax/** changes approved by me. Squash-merge, delete branch,
  CHANGELOG entry. Tag releases per milestone (v0.1.0 ... v1.0.0).
- Never push to main directly after the foundation PR. Never force-push main.

==================================================================
6. AGENTS.md CONTENT (Day 2 — Qodo imports these as review rules)
==================================================================
Write a short project description, setup + verification commands, and 3-5 rules, each with
WHERE it applies and WHY. Start with these and refine them:
1. "Integer money": all amounts in src/** are integer minor units; never use floating point for money.
   Why: floats produce one-cent errors that fail BR-CO rules.
2. "One rounding place": rounding happens only in src/money/round.ts. Why: the EN 16931 totals must
   reconcile line by line; scattered rounding breaks that.
3. "Cite the rule": any change under src/tax/** or src/ubl/** names the business rule ID(s) it
   implements in the code comment and the PR. Why: reviewers must check the code against the source.
4. "Validator is the judge": a change that touches XML output must add or update a fixture under
   fixtures/rules/ and pass the official validator. Why: our own tests can share our misunderstanding.
5. "Synthetic data only": fixtures and examples use made-up parties. Why: privacy and hackathon rules.

==================================================================
STEP 1 — DO THIS NOW, THEN STOP AND REPORT
==================================================================
A. VERIFY FACTS (use web search/fetch; cite sources in docs/PLAN.md; do not rely on memory):
   1. Official EN 16931 validation artifacts (ConnectingEurope/eInvoicing-EN16931) and Peppol BIS
      Billing 3.0 artifacts (OpenPEPPOL/peppol-bis-invoice-3): latest release, file layout, licence.
   2. Whether those XSLTs compile with `xslt3` and run under `saxon-js` in Node; saxon-js licence terms.
   3. The best Docker/Java reference validator (KoSIT validator or phive): image/jar, licence, command.
   4. E-invoicing mandate dates for Belgium, Germany, France, Poland and Peppol countries, from
      government sources, for the README "why" section. Mark anything you could not confirm.
B. VALIDATOR SPIKE FIRST (this is the biggest risk):
   - factory/scripts/fetch-artifacts.sh with pinned versions + SHA-256.
   - Validate one official example invoice in BOTH layers (saxon-js and Docker oracle); show output.
   - If saxon-js cannot run the artifacts, STOP and give me options (e.g. host the Docker validator
     on a free container host, or validate in CI only). Do not silently downgrade.
C. FOUNDATION PR (#1 "chore: project foundation"):
   Next.js scaffold, strict TS, Tailwind + shadcn, ESLint + Prettier, Vitest + fast-check, Playwright,
   validator scripts, CI workflow (including the oracle job), AGENTS.md, README (badges, problem,
   architecture mermaid diagram, setup, data sources and licences, disclaimer, "built with AI agents"
   section), CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, CHANGELOG, LICENSE, THIRD_PARTY_NOTICES,
   .env.example, .github templates, CODEOWNERS, dependabot, labels, milestones, branch protection.
   Link the Vercel project and get a preview deploy working.
D. Write docs/PLAN.md: architecture, phase order (below), risks, and the list of what you need from me.
E. STOP. Give me: a summary of the verified facts (with links), the validator spike result, links to
   PR #1 and the Vercel preview, and an exact list of what I must do by hand.

PHASE ORDER AFTER STEP 1 (each phase ends with real evidence in docs/evidence/):
  P1 Core invoice: money module, VAT S/Z/E/AE, UBL builder, first rules (BR-CO-15 etc., verify IDs),
     PDF export, import-and-validate page, production deploy.
  P2 Factory automation: issue templates, rules-to-issues script, label-triggered agent workflow with
     a retry limit and needs-human escalation, quality gate doc, coverage script and chart.
  P3 Qodo deep features per the challenge days (Toolbox skills, custom review config, ticket context,
     skill, approval workflow with guard on src/tax/**, Arnica, Agent Session Review, /checks,
     Analytics).
  P4 Monitoring and launch: Checkly check on production, demo, final run, fresh-setup test.

Ask me whenever a decision is mine: scope changes, spending money, licence doubts, design direction,
anything under src/tax/**. Never fake data, results, reviews or test passes.
```

---

## Prompt 2 — Complete one challenge day (repeat; fill in the day)

```text
Complete hackathon challenge Day <NN> for Invoicewright.

1. Fetch the official challenge text and follow it EXACTLY (not your memory of it):
   gh api graphql -F n=<DISCUSSION_NUMBER> -f query='query($n:Int!){ repository(owner:"qodo-hackathon",
   name:"software-factory-hackathon"){ discussion(number:$n){ title body } } }' --jq '.data.repository.discussion.body'
   Discussion numbers: Day1=2, Day2=4, Day3=5, Day4=6, Day5=7, Day6=8, Day7=9, Day8=10, Day9=11,
   Day10=12, Day11=13, Day12=14, Day13=15, Day14=16, Day15=17, Day16=18, Day17=19, Day18=20,
   Day19=21, Day20=22, Final=23.
2. Re-read AGENTS.md, docs/PLAN.md and docs/factory/quality-gate.md.
3. Plan the smallest piece of real Invoicewright work that satisfies every step of that challenge.
   Use a real ticket from the backlog (create it first if needed, with rule IDs in the acceptance
   criteria). Tell me the plan and which steps need me (portal settings, approvals, accounts).
4. Do the work through the factory: issue -> branch -> implementation with TDD -> local Qodo review
   (staged + unstaged) -> quality gate -> PR -> Qodo review on the current head -> fixes -> CI green.
5. Check every acceptance criterion by RUNNING the behaviour, including one edge or failure case.
6. Write docs/evidence/day-<NN>.md:
   - what was done, links (issue, PR, commits, CI runs, Qodo review, deploy), real command output
   - where I stepped in and why; what was blocked and the intended setup (mark INCOMPLETE if so)
   - the Discussion reply filled in using that day's template, ready for me to paste
7. Open a docs PR for the evidence file. Do not post to the Discussion yourself.

Day-specific reminders (the challenge text wins if it differs):
- Day 4: trigger = label ready-for-agent; retry limit; stop and add needs-human when stuck.
- Day 5: Qodo Review Standards / Rule Miner first; otherwise propose rules grounded in review comments.
- Days 6-9: Qodo Codebase Wisdom, Review Resolver, Reviewer on staged+unstaged code, saved gate
  "fix valid High/Medium, report Low".
- Day 10: diagram via diagram-design (also export Mermaid), checked against one real ticket.
- Day 11: change Qodo review configuration, rerun on the SAME unchanged PR, compare before/after.
- Day 12: issue URL in the PR description as Qodo's requirement source; check one expectation.
- Day 13: .claude/skills/validate-invoice/SKILL.md, used in a FRESH session on one real task.
- Day 14: Qodo Workflows: label action when no Medium+ findings; approval guard on src/tax/**;
  two real PRs, one outside and one inside the guard, with predicted vs actual outcome.
- Day 15: draft a LinkedIn/X post (diagram + one Qodo catch + one lesson) tagging Qodo; I publish it.
- Day 16: Arnica scan of this repo; one finding investigated or "no findings" with scope.
- Day 17: Qodo Agent Session Review on one PR, one decision (e.g. rounding), one checked consequence.
- Day 18: Qodo `/checks "<failed job URL>"` on a real failed test/build job (not lint), checked
  against the source logs, then a follow-up run.
- Day 19: Qodo Analytics: one question, one repo, 2-3 findings opened, one decision.
- Day 20: Checkly check on the deployed app that creates a known invoice and asserts exact VAT totals
  and a validator PASS; one scheduled passing run and one real controlled failure alert.
```

---

## Prompt 3 — Final run, fresh setup, submission draft (paste once at the end)

```text
Finalize Invoicewright for the hackathon (Discussion #23). Fetch its text first and follow it exactly.

1. FRESH TICKET RUN: create one new small ticket with a clear outcome tied to a business rule
   (pick a rule ID you have verified against the official artifacts). Run it through the whole
   factory: label -> agent -> tests -> validator -> Qodo review -> PR. Record every point where I
   stepped in and every decision the factory could not make. If it stops, record where and what was tried.
2. FRESH SETUP TEST: update README/SETUP.md. Then in a new temp folder, in a fresh session, follow ONLY
   the README from `git clone`. Fix every missing command, dependency, env var or setting and retry.
   List what still needs a manual step (e.g. Qodo app install, ANTHROPIC_API_KEY secret, Checkly login).
3. HYGIENE: scan the full git history for secrets (gitleaks via docker or equivalent), check licences
   in THIRD_PARTY_NOTICES.md, check all README links, make sure the repo is public.
4. EVIDENCE INDEX: docs/evidence/README.md linking every day's evidence file and its status
   (DONE / INCOMPLETE with the blocker).
5. Release v1.0.0 with a CHANGELOG entry.
6. Draft docs/evidence/final.md using the Discussion #23 template:
   My project (repo, what it does and how it works, what I built during the challenge, assistance
   received: Claude Code wrote most code under my direction, Qodo reviewed, open-source libraries
   listed), My factory run (ticket, tests, Qodo review, PR, where I stepped in), Fresh setup
   (guide, what worked, what I fixed, what is still manual), Optional (demo link, links to earlier
   day submissions). I post it myself.
7. Tell me anything that is still unverified or INCOMPLETE. Do not round it up to "done".
```
