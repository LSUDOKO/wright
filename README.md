# Invoicewright — AI drafts, founders decide

**AI Agents for Founders Challenge — HETIC 2026**

Turn agreed client work into a source-backed invoice proposal, challenge the output, confirm your own VAT treatment, and approve a validated XML/PDF export. Invoicewright accelerates **one concrete early-stage founder task: preparing an invoice for an agreed B2B engagement**. It never sends an invoice, initiates a payment, or chooses tax treatment for you.

[Judge walkthrough](JUDGES.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Testing](docs/TESTING.md) · [Deployment](docs/DEPLOYMENT.md) · [Demo script](docs/VIDEO.md)

## Why this task

A founder who has won a first customer still has to copy agreed scope, quantities and prices into an invoice, check identifiers and tax treatment, and validate the document. Automating transcription is useful; delegating the underlying commercial or tax judgment is not. Invoicewright separates those responsibilities visibly.

### Complete workflow

1. Paste up to 2,000 characters of agreed work terms, using synthetic or redacted data in the public demo.
2. A free-access model proposes commercial fields and an exact source excerpt for every field. Deterministic schema and provenance checks reject unsupported output.
3. Inspect the proposal **before it changes the invoice**. Record what you challenged, reject it without changing the draft, or explicitly apply it.
4. If lines are proposed, supply and confirm VAT treatment yourself. The model cannot output VAT category, VAT rate, seller details, numbering or totals.
5. Correct remaining fields in the editor. Prices, quantities, VAT and totals use the existing exact decimal/integer arithmetic, not model calculations.
6. Run the official EN 16931 / Peppol Schematron business rules on the current XML.
7. Confirm commercial facts and VAT, then click **Approve reviewed invoice**. XML/PDF export and optional account saving stay locked until approval.
8. Download XML, PDF and a local review-evidence JSON file. Any edit, reset, new source or other-tab update invalidates validation/approval. Approval does not survive a reload.

There is one model call per live proposal and no automatic repair, agent swarm, paid fallback or external action. The workflow deliberately stops at missing information, unsupported citations, model truncation, quota failure or failed validation.

## Try it at no cost

### Requirements

- Node.js 22 or later and pnpm 11.11.0.
- Internet for initial dependency and pinned validation-artifact downloads.
- A Groq **Free-plan** account/key for live inference. No card-funded plan, premium subscription or paid credits may be used for the challenge runtime.
- Java 17+ only for the optional independent KoSIT oracle verification.

```bash
git clone https://github.com/LSUDOKO/wright.git
cd wright
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000/new`. Without a key, use **Load synthetic proposal (not live AI)** or the manual editor. The deterministic synthetic proposal exercises the complete review/validation/approval/export UX with zero model calls; **it is not evidence of a live AI run**.

For a genuine model run, create a private `.env.local`:

```dotenv
GROQ_API_KEY=your_free_plan_key
GROQ_PLAN=free
GROQ_MODEL=openai/gpt-oss-20b
```

Restart the app after changing environment variables. Check the account's actual plan in the provider console; `GROQ_PLAN=free` is an explicit operator declaration, **not an automated billing audit**. Never publish a key. The only accepted runtime models are `openai/gpt-oss-20b` and `openai/gpt-oss-120b`; model availability and quotas must be verified for the account used.

The public deployment URL from the existing project is `https://invoicewright.vercel.app`. **The HETIC changes are not published by a local checkout.** Use the setup above until the maintainer deploys and verifies a new full run. Judges must have a free test route throughout the judging period.

## Architecture diagram

```mermaid
flowchart TD
    F[Founder: agreed work terms] --> UI[Browser: source and staged proposal]
    UI --> API[Next.js /api/draft: size and quota guards]
    API --> G[Groq Free: one bounded model call]
    G --> P[Strict schema + exact-source checks]
    P --> UI
    UI --> H{Human checkpoint: challenge / reject / apply}
    H -->|Reject| UI
    H -->|Apply + human-supplied VAT| E[Invoice editor: browser-local draft]
    E --> M[Exact decimal / integer calculations]
    M --> V[Next.js /api/validate: pinned Schematron in workers]
    V --> A{Current rules pass + human confirmation + approval}
    A -->|Not approved / edit / failed rules| E
    A -->|Approved| X[Local XML, PDF and review evidence]
```

The standalone `/validate` page remains available. Optional Clerk/Go/Postgres accounts are not required by the founder demo and are off unless configured. Developer tooling and reference-validation scripts are not runtime AI agents.

## Human Judgment

| Agent / deterministic code does                      | Founder decides                                               |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Extract source-backed commercial fields              | Whether the source is agreed, relevant and accurate           |
| Show exact citations and a staged proposal           | Accept, reject or correct the proposal and record a challenge |
| Check field schemas and compute money                | Customer identity, missing identifiers and commercial terms   |
| Run published business rules                         | VAT treatment and whether specialist advice is needed         |
| Gate exports against current validation and approval | Whether the reviewed invoice is ready to export               |

Approval is consequential, not a decorative modal: without it exports are disabled; rejection leaves the invoice unchanged; edits revoke it. The evidence file contains the actual final draft, proposal/source/decision, challenge note, reported model usage, validation verdict, SHA-256 hashes and approval timestamp. It is a local review record, **not tamper-proof legal audit infrastructure**.

## Equal Access AI / AI Disclosure Statement

| Model, provider or tool                                                                | Role                                                             | Access / plan                                        | Calls or tokens per run                                                              |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `openai/gpt-oss-20b` on Groq                                                           | Default live extraction of commercial fields                     | Operator must use Groq Free; open-weight model       | 1 call per proposal; max 1,800 completion tokens; actual usage shown when reported   |
| `openai/gpt-oss-120b` on Groq                                                          | Optional allow-listed alternative                                | Operator must verify Free-plan availability          | Same one-call bound and usage reporting                                              |
| Synthetic proposal fixture                                                             | Keyless UX demonstration and regression testing                  | Local, deterministic, no model                       | 0 calls / 0 tokens; clearly labeled, never called live inference                     |
| Zod, exact decimal code, SaxonJS / official Schematron                                 | Output validation, calculations and business-rule checks         | Local open-source/reference components; see licenses | 0 AI calls                                                                           |
| Qoder                                                                                  | AI-assisted implementation/documentation of the HETIC adaptation | Development tool only; runtime does not depend on it | Development usage not measured; model identifier is not exposed here                 |
| Claude Code, Qodo, coding scripts and review tools recorded in the existing repository | Historical AI-assisted building/review                           | Development only, not the submitted runtime          | Historical model/plan/token details were not fully recorded; see retained provenance |

No runtime inference uses the optional developer coding-agent workflows. The app makes no automatic paid-provider fallback. Initial setup downloads packages/rules, not AI credits. Each extraction request is capped at 2,000 source characters and 1,800 output tokens; reported prompt/completion tokens appear in the proposal and approved evidence. Unreported usage is displayed as unknown, not fabricated.

Conservative per-instance guards permit at most one request per client per minute, two site requests per minute and 75 site requests per rolling day. They reset on process restart and are **not distributed rate limits**. The provider's account-level free quota is the final boundary; 429/timeout failures preserve the draft and offer manual continuation.

## Time-Saved Report

**Task:** prepare and review one simple invoice from an agreed work order, including validation and final export. Setup time and unrelated tax research are separate and must not be hidden.

The following is a **reasoned planning estimate, not a measured result**:

| Step                                             | Manual estimate | Assisted estimate |
| ------------------------------------------------ | --------------: | ----------------: |
| Read agreed work and confirm applicability       |           3 min |             3 min |
| Transcribe fields / extract and inspect proposal |           7 min |             2 min |
| Verify VAT/identifiers and validate the invoice  |           3 min |             3 min |
| Final approval and export                        |           2 min |             2 min |
| Total                                            |          15 min |            10 min |

Estimated saving: **5 minutes per simple invoice (about 33%)**. This is a hypothesis based on reducing repetitive transcription; it is not a founder study, production metric, or guaranteed benefit. Missing details, corrections, unfamiliar VAT or quota failure can eliminate the saving.

For measured submission evidence, use 3–5 matched synthetic work orders, counterbalance manual/assisted order where possible, and time the **same correct deliverable**. Include reading, model wait, human review, corrections, failed attempts, validation, approval and export. Record participant/run count, raw durations, correctness checks and whether inference was live. Report median/manual minus assisted time and negative results honestly. Do not substitute automated test duration for founder time saved.

## Judging criteria → inspectable evidence

| HETIC criterion                | Weight | Evidence in this project                                                                                   |
| ------------------------------ | -----: | ---------------------------------------------------------------------------------------------------------- |
| Business value & time saved    |    25% | One specific invoice-preparation task; transparent estimate and matched-task measurement protocol          |
| Human judgment by design       |    20% | Staged source review, rejection, human-only VAT and mandatory final approval                               |
| Agent design & reliability     |    20% | Strict provenance/schema checks, deterministic money, official rules, stale-state guards and failure tests |
| Frugality & accessibility      |    15% | One bounded free-model call, no paid fallback, keyless labeled sample, no required account                 |
| User experience                |    10% | One browser workflow, visible sources, explicit next steps and local exports                               |
| Documentation & responsible AI |    10% | Architecture, setup, disclosure, privacy, limitations and honest verification status                       |

These are the organizer's weights, not predicted scores. Published rules describe a jury; this repository does not claim an automated AI judge.

## Responsible AI and limitations

- **Data:** all included examples, fixtures and demonstration parties are synthetic. The initial invoice is an example, not a discovered customer or verified tax profile.
- **Privacy:** drafts are stored in browser localStorage and persist until reset; do not use a shared device for sensitive invoices. Live extraction sends source text through the app server to Groq. Official validation sends XML to the app server for in-memory processing. Exported review evidence contains source and invoice details; keep it private.
- **Retention:** the app does not intentionally log source text/provider responses or persist model requests. Provider retention/training policies and host operational logs are outside the app's control; check them before using confidential data. Optional accounts store documents only if explicitly enabled and used.
- **Grounding limits:** an exact quote verifies provenance, not contractual truth, correct semantic association, identity, consent or fraud. A malicious or contradictory source can still contain plausible facts. Review every field.
- **Bias:** the extraction prompt and sample are English-centric and the invoice workflow targets EN 16931/Peppol-style documents; performance elsewhere is not established.
- **Tax:** the model cannot select VAT. Rule validation is not XSD validation, identity verification, tax advice or assurance of legal compliance. Supported line treatments are S/Z/E/AE; more complex allowances, prepayments and jurisdiction-specific cases require additional work/advice. An existing VAT rounding concern for zero-minor-unit currencies such as JPY remains unresolved; do not claim all-currency tax correctness. The demonstration uses the tested EUR case.
- **Failures:** missing facts, rejected citations, malformed/truncated output, provider errors and validation failures block automatic progression. Manual editing remains available; no silent fallback is presented as AI success.
- **Approval:** browser gates prevent accidental export in the UI, not deliberate modification by someone controlling their own browser. Local evidence is not an authenticated approval service.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm format:check
pnpm test
pnpm exec playwright install chromium
pnpm build
pnpm test:e2e --workers=2
pnpm artifacts --oracle
pnpm oracle
```

Tests distinguish mocked model responses, deterministic sample runs and genuine inference. Browser coverage includes rejection, human VAT, approval-gated XML/PDF/evidence, edits/reverts/reloads/resets, other-tab changes, stale proposals and validation outages. See [Testing](docs/TESTING.md) for recorded results and limitations.

## Originality and reuse disclosure

This is an adaptation of the existing Invoicewright repository. The editor, exact money/tax calculations, UBL/PDF builders, validation machinery and developer tooling predate this HETIC adaptation; their history, licenses and evidence are retained. The HETIC work adds source-backed staged proposals, human-controlled VAT, enforced approval/export gates, review evidence, reliability tests and founder-oriented submission documentation. It does **not** claim that the entire application was built from scratch for this challenge.

The repository creation date alone does not prove the development date of every component. Participants must confirm that substantive project creation meets the organizer's permitted period and declare pre-existing components. If uncertain, ask the organizer; this README does not certify eligibility.

## Final submission checklist

- [ ] Confirm every teammate meets student/age eligibility and the team has 2–4 members.
- [ ] Verify a complete genuine Free-plan model run; show actual model/usage and the human checkpoint.
- [ ] Deploy the changed app or provide the tested no-cost local environment for judges.
- [ ] Record and upload a new **≤3-minute** full-run video; do not reuse an older longer video as the HETIC demo.
- [ ] Complete the English Devpost page with disclosure, time report, Human Judgment and Responsible AI sections.
- [ ] Replace planning estimates with measured observations where feasible; otherwise label estimates explicitly.
- [ ] Review secrets and test the submitted repository/setup on a cold start.
- [ ] Click **Submit**, not merely save a draft, before the deadline.

Formal rules state December 18, 2026 at 17:00 CET (21:30 IST); the later organizer update and live schedule state 23:00 CET (03:30 IST December 19). Aim for the earlier cutoff. No deployment, upload or Devpost submission occurs merely by running this source locally.

## License

MIT for project code. Validation artifacts retain their upstream licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Challenge sources

- [Overview and requirements](https://ai-agents-founders-hetic-26.devpost.com/)
- [Official rules](https://ai-agents-founders-hetic-26.devpost.com/rules)
- [Organizer updates](https://ai-agents-founders-hetic-26.devpost.com/updates)
- [Schedule](https://ai-agents-founders-hetic-26.devpost.com/details/dates)
