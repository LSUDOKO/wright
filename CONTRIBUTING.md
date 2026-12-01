# Contributing to Invoicewright

Thanks for helping. Read [AGENTS.md](AGENTS.md) first: its rules apply to humans and agents alike.

## Workflow

1. Pick or open an issue. Rule work uses the **Business rule** template and names the rule ID.
2. Branch from `main`: `rule/br-co-15-…`, `feat/…`, `fix/…`, `docs/…`.
3. Write the test first (unit/property test, and a fixture under `fixtures/rules/<RULE>/` for any
   XML change). Then implement.
4. Run the checks:
   ```bash
   pnpm lint && pnpm typecheck && pnpm format:check && pnpm test
   pnpm build && pnpm test:e2e
   pnpm artifacts --oracle && pnpm oracle   # Java 17+
   ```
5. Run a local Qodo review (`qodo review`) and fix valid High/Medium findings.
6. Open a PR with the template filled in. CI and the Qodo review must pass on the latest commit.
7. Changes under `src/tax/**` need the `tax-approved` label from a maintainer.

## Labels

`needs-triage` → `ready-for-agent` → `agent-working` → `in-review` → `qodo-approved` / `needs-human`.
Only maintainers set `ready-for-agent` and `tax-approved`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `test:`, `docs:`,
`chore:`, `ci:`, `refactor:`. Squash-merge only.

## Data

Synthetic data only. Never commit real company data, VAT numbers, IBANs or personal data.
