# Invoicewright — founder-agent development brief

Current target: **AI Agents for Founders Challenge — HETIC 2026**. Read [README](../README.md), [AGENTS.md](../AGENTS.md), [Architecture](ARCHITECTURE.md) and [Testing](TESTING.md) before changing code. This brief describes scope; it grants no permission to publish, spend money, change secrets or weaken review gates.

## One founder task

Prepare an invoice from agreed client-work terms. Preserve the existing exact-money calculations, UBL/PDF generation and official-rule validation. The submitted agent is the source-backed invoice workflow, not developer coding automation.

## Required boundaries

- Use only an explicitly declared Free-plan runtime with allow-listed models; no paid fallback, premium runtime dependency or automatic repair loop.
- Treat source text and model output as untrusted. Require strict schemas and exact source quotes for every proposed scalar; never invent missing facts.
- Stage proposals without modifying the invoice. The founder can challenge, reject or explicitly apply them.
- Keep VAT category/rate, seller, numbering and totals outside model output. VAT is a human decision; money is calculated deterministically.
- Bind validation and approval to the current draft and review state. Edits, resets, source changes, other-tab updates and reloads must not preserve old approval.
- Lock XML/PDF export and optional account saving until current validation passes and the founder explicitly approves commercial facts and VAT.
- Produce local review evidence containing actual source, decision, usage, draft, validation and hashes. Describe it as a local record, not authenticated compliance infrastructure.
- No sending invoices, taking payments or making external business decisions.

## Verification

Run the commands in [Testing](TESTING.md), then use the actual app through both a successful workflow and rejection/failure cases. Distinguish mocked provider tests, deterministic sample runs and genuine model inference. Never invent test output, sources, screenshots, time savings, usage or deployment status.

Read this installed Next.js version's guides before framework edits. Preserve integer money, the single rounding module and all protected-path rules. Tax changes require human approval; do not add that approval yourself.

## Submission documentation

Map all six published judging criteria to inspectable behavior. Include architecture, no-cost setup, model/provider/plan/call disclosure, a clearly labeled time estimate or measured report, Human Judgment, privacy and limitations. Retain truthful reuse and AI-assisted building disclosure. Do not present historical development records as current founder-runtime evidence.

The remaining external requirements are in [HUMAN_TODO.md](HUMAN_TODO.md). Do not commit, push, deploy, upload a video, modify account settings or submit Devpost without explicit authorization.
