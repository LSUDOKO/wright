# The Wrightshop factory loop

![Business rule coverage](coverage.svg)

```
pnpm coverage ──> coverage.json ──> pnpm rules-to-issues ──> issue (rule, needs-triage)
                                                                  │ human triages, adds ready-for-agent
                                                                  v
            quality gate (quality-gate.md) <── one PR "Closes #N" <── .github/workflows/agent.yml
```

| Piece                         | What it does                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm coverage`               | Reads every rule (`<svrl:failed-assert>` id, flag, message) from the two pinned XSLTs in `artifacts/artifacts.lock.json` (`xslt.cen`, `xslt.peppol`). A rule is covered when `fixtures/rules/<RULE-ID>/scenario.json` exists. Writes `coverage.json` and `docs/factory/coverage.svg`. Run `pnpm artifacts` first.                                                                                                |
| `pnpm rules-to-issues`        | Dry run by default: lists the issues it would open for uncovered rules (`--limit N`, default 10). `--apply` creates them with `gh issue create`, labels `rule` + `needs-triage`, and skips a rule when an issue titled `rule: <ID> ...` already exists. It never adds `ready-for-agent`.                                                                                                                         |
| `.github/workflows/agent.yml` | Runs when a human adds `ready-for-agent`. Claude Code (`anthropics/claude-code-action@v1`) follows AGENTS.md and opens one PR that closes the issue; the PR then goes through the normal quality gate. A failed run removes `ready-for-agent` and posts a marker comment, so re-adding the label retries. After 2 failed attempts the issue gets `needs-human`. Without the `ANTHROPIC_API_KEY` secret it skips. |

## Human setup

- Install the Claude GitHub App on the repository (the workflow authenticates through it via OIDC,
  so the agent's PRs trigger `ci` and `tax-guard`).
- Add the `ANTHROPIC_API_KEY` repository secret.
- Labels used: `rule`, `needs-triage`, `ready-for-agent`, `agent-working`, `needs-human`.
- Only humans add `ready-for-agent` and `tax-approved`.
