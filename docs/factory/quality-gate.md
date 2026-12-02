# Quality gate — the Wrightshop definition of done

A ticket is done, and its PR may be merged, only when **all** of these hold on the **current head commit**:

| #   | Gate                                                  | How it is checked                                                                                                                                                                                             |
| --- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Unit + property tests pass                            | CI job `checks` (`pnpm test`, Vitest + fast-check)                                                                                                                                                            |
| 2   | Lint, types, formatting, build, E2E pass              | CI job `checks`                                                                                                                                                                                               |
| 3   | The official validator agrees                         | CI job `oracle`: SaxonJS (layer 1) and KoSIT (layer 2) report the same rule IDs on every fixture and official example, and every `scenario.json` expectation holds                                            |
| 4   | Qodo review clean                                     | Local `qodo review` before the PR, then the Qodo PR review on the head commit, read via `qodo-review-resolver`: **no valid High/Medium findings left**. Low findings are listed in the PR for the maintainer. |
| 5   | Acceptance criteria verified by running the behaviour | PR "Evidence" section, including one edge or failure case                                                                                                                                                     |
| 6   | Human approval for `src/tax/**`                       | Required check `tax-guard`: label `tax-approved`, added by a human only. A later push that touches `src/tax/**` removes the label and fails the check until a human approves again.                           |
| 7   | CI green                                              | Required status checks `ci` and `tax-guard` on `main`                                                                                                                                                         |

## Severity mapping

Qodo labels findings by action level; the gate reads them as:

| Qodo `action_level`       | Gate severity | Blocks merge                                |
| ------------------------- | ------------- | ------------------------------------------- |
| `action_required`         | High          | Yes, until fixed or dismissed with a reason |
| `remediation_recommended` | Medium        | Yes, until fixed or dismissed with a reason |
| `informational`           | Low           | No; listed in the PR for the maintainer     |

## Finding triage

- **Valid High/Medium** → fix in the same PR, re-run checks and review.
- **Valid Low** → fix if cheap, otherwise list in the PR and open a follow-up issue.
- **Not valid** → dismiss in Qodo with a reason (`qodo pr-review-session dismiss`), quote the reason in the PR.
- The coding agent gets at most **3 fix rounds** per PR. After that the PR gets `needs-human`.

## Evidence

Every claim in a PR links to the real CI run, the real Qodo review or pastes real command output.

## Where tickets come from

`pnpm coverage` and `pnpm rules-to-issues` turn uncovered official rules into issues; `.github/workflows/agent.yml` works an issue once a human adds `ready-for-agent`. See [README.md](README.md).
