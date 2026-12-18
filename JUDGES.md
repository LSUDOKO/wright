# HETIC 2026 judge guide

## What to evaluate

Invoicewright automates transcription of agreed client work into an invoice proposal. The founder retains control over source relevance, commercial facts, identifiers, VAT and final export. The submitted agent is the founder workflow, not the repository's historical coding-agent factory.

## Free cold-start walkthrough

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000/new`. No login, payment or database is required.

1. Observe that XML/PDF export is locked.
2. Load **synthetic proposal (not live AI)**. This fixture makes zero model calls; it tests the product workflow, not model quality.
3. Inspect the field/source table. Record a disagreement and **Reject proposal**: the original invoice remains unchanged.
4. Load the proposal again. Supply standard VAT and rate `21` for this explicitly synthetic scenario, confirm that it is your decision, and apply the reviewed proposal.
5. Change the quantity from `4` to `5` to demonstrate human correction. The deterministic amount due becomes `605.00` EUR.
6. Check with official rules. Confirm commercial fields and VAT, then approve the invoice.
7. Download XML, PDF and review evidence. Inspect the final draft, source/citations/decision, hashes, rule verdict and usage record.
8. Edit or reset the invoice: exports immediately lock again. Reload also requires fresh review/validation/approval.

### Genuine free-model test

Configure a private `.env.local` with a verified Groq Free-plan key, `GROQ_PLAN=free`, and `GROQ_MODEL=openai/gpt-oss-20b`, then restart. Paste the synthetic agreed-work source and click **Propose with free AI**. The same checkpoint applies. Inspect model/call/token reporting; unknown usage is not made up. No automatic paid fallback exists.

A keyless fixture run must not be represented as a genuine agent run in the submission video. Account quota errors preserve the draft and allow manual continuation. See [README](README.md) for complete setup/disclosure.

## Claim → code → verification

| Claim                                                       | Implementation                                      | Verify                                                                              |
| ----------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Every proposed scalar has exact source evidence             | `src/ai/draft.ts`                                   | `src/ai/draft.test.ts`: invented/missing/duplicate/mismatched evidence is rejected  |
| AI cannot output VAT or totals                              | Strict patch schema and prompt in `src/ai/draft.ts` | Tests reject tax fields, seller changes, unknown fields and numeric floats          |
| AI proposals do not silently overwrite edits                | `src/app/new/ai-fill.tsx`, draft revision store     | Staged/rejected/stale proposal browser tests                                        |
| One bounded model call and explicit free-plan configuration | `src/app/api/draft/route.ts`                        | API tests: model allow-list, one call, usage, quotas, timeout and private errors    |
| Money is deterministic                                      | `src/money/`, `src/tax/`                            | Existing unit/property tests; model never supplies totals                           |
| Actual official Schematron business rules run               | `src/validate/`, pinned artifacts                   | Real validation API/E2E tests and independent KoSIT oracle                          |
| Export needs current validation and human approval          | `src/app/new/editor.tsx`                            | E2E: export disabled before approval and after edits/reload/reset/other-tab changes |
| Review evidence belongs to the approved document            | `src/app/new/editor.tsx`                            | Download JSON; inspect source/draft/XML hashes, rule result and human confirmations |
| Validator outage does not produce a pass                    | Editor and validation API                           | Outage/failure browser tests                                                        |

## Rubric

Business value/time saved 25%; human judgment 20%; design/reliability 20%; frugality/accessibility 15%; UX 10%; documentation/responsible AI 10%. The [README mapping](README.md#judging-criteria--inspectable-evidence) identifies evidence for each criterion. These are published weights, not predicted scores.

## Honest limits

The README's 15-minute manual / 10-minute assisted comparison is a **reasoned estimate, not measured founder data**. Use the matched-task protocol to obtain observations; automated test duration is not time saved. Grounded quotes do not prove contracts, identities or semantic correctness. Validation does not include XSD or legal/tax certification. Optional accounts are outside the core demo. Local review records are not tamper-proof audit infrastructure.

See [Testing](docs/TESTING.md) for verification results, [Architecture](docs/ARCHITECTURE.md) for the system diagram, and [Video](docs/VIDEO.md) for a ≤3-minute script. Live inference, hosted deployment, video upload and actual Devpost submission require independent verification; no source change performs them automatically.
