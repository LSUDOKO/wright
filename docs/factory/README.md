# The Wrightshop factory loop

![Business rule coverage](coverage.svg)

```
pnpm coverage ──> coverage.json ──> pnpm rules-to-issues ──> issue (rule, needs-triage)
                                                                  │ human triages, adds ready-for-agent
                                                                  v
            quality gate (quality-gate.md) <── one PR "Closes #N" <── .github/workflows/agent.yml
```

| Piece                         | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm coverage`               | Reads every rule (`<svrl:failed-assert>` id, flag, message) from the two pinned XSLTs in `artifacts/artifacts.lock.json` (`xslt.cen`, `xslt.peppol`). A rule is covered when `fixtures/rules/<RULE-ID>/scenario.json` exists. Writes `coverage.json` and `docs/factory/coverage.svg`. Run `pnpm artifacts` first.                                                                                                                                                                                                  |
| `pnpm rules-to-issues`        | Dry run by default: lists the issues it would open for uncovered `fatal` rules (`--limit N`, default 10); `warning` rules are skipped because `pnpm oracle` checks error-level results only. `--apply` creates them with `gh issue create`, labels `rule` + `needs-triage`, and skips a rule when an issue titled `rule: <ID> ...` already exists (any label, any state). It never adds `ready-for-agent`.                                                                                                         |
| `pnpm qodo-stats`             | Reads the Qodo review session of every non-Dependabot PR (`qodo read pr-review-session findings`) and counts findings by status and action level. `--exclude 49` leaves PRs out of the totals. Needs `gh`, a logged-in `qodo` CLI and `jq`.                                                                                                                                                                                                                                                                        |
| `.github/workflows/agent.yml` | Runs when a maintainer (admin or maintain role) adds `ready-for-agent`; from anyone else the label is removed. Claude Code (`anthropics/claude-code-action@v1`) follows AGENTS.md and opens one PR that closes the issue; the PR then goes through the normal quality gate. A failed run removes `ready-for-agent` and posts a marker comment, so re-adding the label retries. After 2 failed attempts the issue gets `needs-human`. Without a `CLAUDE_CODE_OAUTH_TOKEN` (or `ANTHROPIC_API_KEY`) secret it skips. |

## Human setup

- Install the Claude GitHub App on the repository (the workflow authenticates through it via OIDC,
  so the agent's PRs trigger `ci` and `tax-guard`).
- Add the `CLAUDE_CODE_OAUTH_TOKEN` repository secret: run `claude setup-token` (Claude Pro/Max
  subscription), then `gh secret set CLAUDE_CODE_OAUTH_TOKEN` and paste the token. An
  `ANTHROPIC_API_KEY` secret works instead, billed as API usage.
- Labels used: `rule`, `needs-triage`, `ready-for-agent`, `agent-working`, `needs-human`.
- Only humans add `ready-for-agent` and `tax-approved`.
