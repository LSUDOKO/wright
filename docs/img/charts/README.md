# README charts

Every number in these charts comes from a command that was run on 2026-12-03 (UTC). The raw output
is saved in [`data/`](data/), and the SVGs are drawn from it by
[`factory/scripts/charts.ts`](../../../factory/scripts/charts.ts). No number is typed in by hand.

## Rebuild

```bash
# 1. Snapshot the data (needs gh and the Qodo CLI, both logged in)
gh pr list -R LSUDOKO/wright --state all -L 500 --json number,title,state,createdAt,mergedAt,author \
  > data/prs.json   # then trimmed to those fields and sorted by number with jq
for n in $(jq -r '.[] | select(.author.login != "app/dependabot") | .number' data/prs.json); do
  qodo read pr-review-session findings --pr-url "https://github.com/LSUDOKO/wright/pull/$n" --json |
    jq -r --arg n "$n" '.findings[]? | [$n, .attribution_status, .action_level, .category] | @tsv'
done | sort -t$'\t' -k1,1n -s > data/qodo-findings.tsv
gh run list -R LSUDOKO/wright --workflow ci.yml --limit 300 --json conclusion,createdAt,event > data/ci-runs.json
pnpm test          # "Test Files 12 passed (12) / Tests 97 passed (97)" -> data/tests.json
pnpm coverage      # coverage.json at the repo root: 9 of 1,144 rules

# 2. Draw
node --import tsx factory/scripts/charts.ts
```

`factory/scripts/qodo-stats.sh` prints the same Qodo counts as a text summary.

## The charts and their data

### headline.svg

| Number  | What                                                       | Source                                         |
| ------- | ---------------------------------------------------------- | ---------------------------------------------- |
| 97      | unit + property tests, 12 files                            | `pnpm test` (Vitest + fast-check)              |
| 118/147 | Qodo findings implemented                                  | `data/qodo-findings.tsv`                       |
| 49      | PRs merged (38 by the maintainer and agent, 11 Dependabot) | `data/prs.json`                                |
| 177/201 | CI runs that succeeded (15 failed, 9 cancelled)            | `data/ci-runs.json`                            |
| 9/1,144 | official rules with a fixture                              | `coverage.json` (EN 16931 9/979, Peppol 0/165) |

### qodo-outcomes.svg: findings by action level

| Action level            | Implemented |   Open | Raised after merge | Outdated |   Total |
| ----------------------- | ----------: | -----: | -----------------: | -------: | ------: |
| Action required         |          24 |      1 |                  3 |        0 |      28 |
| Remediation recommended |          81 |     10 |                  5 |        1 |      97 |
| Informational           |          13 |      7 |                  2 |        0 |      22 |
| **Total**               |     **118** | **18** |             **10** |    **1** | **147** |

### qodo-categories.svg: findings by category

| Category        | Implemented | Open | Raised after merge | Outdated | Total |
| --------------- | ----------: | ---: | -----------------: | -------: | ----: |
| Correctness     |          66 |   12 |                  6 |        1 |    85 |
| Reliability     |          23 |    2 |                  2 |        0 |    27 |
| Security        |          16 |    1 |                  1 |        0 |    18 |
| Maintainability |           5 |    1 |                  1 |        0 |     7 |
| Observability   |           4 |    2 |                  0 |        0 |     6 |
| Performance     |           2 |    0 |                  0 |        0 |     2 |
| Testability     |           2 |    0 |                  0 |        0 |     2 |

### qodo-per-pr.svg: findings per pull request

25 PRs have findings; per-PR rows are in `data/qodo-findings.tsv`. Notes:

- PR #49 is a closed re-review experiment on the code of PR #14 (Day 11). It is included here.
- "Raised after merge" (`detected_after_merge`): Qodo finished its review after the PR was merged.
  Four are on #65 (docs) and six on #66 (Fill with AI), three of them action required. The
  default-model one ("AI fill fails with the default model") was fixed later in `e6a7073`.

### prs-merged.svg: merged PRs by Conventional Commit type

| Type  | Maintainer and agent | Dependabot |
| ----- | -------------------: | ---------: |
| chore |                    1 |         11 |
| docs  |                   12 |          0 |
| feat  |                   10 |          0 |
| test  |                    8 |          0 |
| fix   |                    5 |          0 |
| ci    |                    2 |          0 |

Merged per day (UTC): 4 on 1 Dec, 43 on 2 Dec, 2 on 3 Dec.

Colours: cobalt `#2f5bd3` and mustard `#e0a82e` from [docs/brand.md](../../brand.md), grey for
the remainder. The pair passes the dataviz palette check for colour-blind separation; mustard is
below 3:1 against paper, so every bar carries its total as text and these tables give every value.
