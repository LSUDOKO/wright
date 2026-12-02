# Day 6 — Ask your codebase before you build

Challenge: Discussion #8. Investigation run 2026-12-01 ~23:20 UTC (2026-12-02 local time).

**Status: DONE (2026-12-02).** A real Codebase Wisdom investigation was run and checked against the files, and the revised work order was posted on issue #19 (comment linked below). Limit kept from before: the ticket already had a first implementation PR (#20), so this covers its unbuilt part.

## Connection

The Qodo Agentic Toolbox is installed for the coding agent: the `qodo` CLI 2.9.1 (logged in) and the
`qodo-codebase-wisdom`, `qodo-review`, `qodo-review-resolver` skills in `~/.claude/skills/`. The
investigation used the read-only managed tools that the Codebase Wisdom skill drives
(`qodo read codebase …`, `qodo read pull-request …`). Nothing was written to GitHub or Qodo.

## Original work order

Ticket [#19](https://github.com/LSUDOKO/wright/issues/19), read through Wisdom
(`qodo read codebase get-issue --repo LSUDOKO/wright --number 19`):

```
factory: rule coverage, rules-to-issues and the agent workflow
## Goal
Close the Wrightshop loop: the official rules become the backlog, an agent implements a ticket when a human labels it, and coverage shows progress against the real validator.

## Acceptance criteria
- `pnpm coverage` reads every rule ID from the pinned CEN and Peppol XSLTs and writes coverage.json + docs/factory/coverage.svg (covered = fixtures/rules/<ID>/scenario.json exists).
- `pnpm rules-to-issues` turns uncovered rules into `rule` + `needs-triage` issues; dry run by default, idempotent, never adds `ready-for-agent`.
- `.github/workflows/agent.yml` runs on `ready-for-agent`, skips cleanly without the secret, and escalates to `needs-human` after 2 failed attempts.
```

Proposed implementation: PR [#20](https://github.com/LSUDOKO/wright/pull/20) (branch
`feat/factory-automation`, head 1d9feaf at the time of the investigation).

## Questions asked and what came back

**Q1. Where does the factory decide that a PR closes its ticket, and what format does it expect?**

```
$ qodo read codebase grep --repo LSUDOKO/wright --pattern "Closes|Fixes|Resolves" --json
resolved_ref: main (7352b61) → .github/PULL_REQUEST_TEMPLATE.md:3 "Closes #"
$ qodo read codebase grep --repo LSUDOKO/wright --ref feat/factory-automation \
    --pattern "Closes|Fixes|Resolves|qodo|needs-human" --path-glob ".github/**" --json
.github/PULL_REQUEST_TEMPLATE.md:3   "Closes #"
.github/PULL_REQUEST_TEMPLATE.md:24  "- Local `qodo review`:"
.github/workflows/agent.yml:7        "... After 2 failed attempts the issue gets `needs-human` instead."
.github/workflows/agent.yml:80,92,173 (needs-human hand-over)
.github/workflows/agent.yml:140      "contains `Closes #${{ github.event.issue.number }}` and follows"
```

Checked against the file: `agent.yml` "Check that a PR closes the issue" searches open PRs with a
regex `(close[sd]?|fix(e[sd])?|resolve[sd]?) #N`. **Finding:** PRs #18 and #20 themselves say
`Closes 17` / `Closes 19` without `#`; they would fail this check and do not link their tickets.

**Q2. Does the agent workflow run Qodo review and fix findings?**
Same grep: the only `qodo` match under `.github/**` is the PR template. **Verified: no Qodo step in
`agent.yml`.** The agent opens a PR and stops; the hosted Qodo review runs, but nothing feeds its
findings back to the agent. This misses Day 4 step 2 and quality gate #4.

**Q3. What have reviewers flagged in our workflows before?**

```
$ qodo read pull-request review-history --repo LSUDOKO/wright --file-path .github/workflows --limit 20 --json
PR#16 [definitely_accepted] bug,ci | Deprecated CodeQL action version | .github/workflows/codeql.yml:23
PR#16 [definitely_accepted] security,ci | Mutable action version tags | .github/workflows/codeql.yml:22
PR#2 [definitely_rejected] requirement-gap | Tax guard excluded from aggregate | .github/workflows/ci.yml:82
```

Useful: pin actions by SHA (agent.yml still uses `actions/checkout@v4`, `pnpm/action-setup@v4`,
`actions/setup-node@v4`, `actions/setup-java@v4` and `anthropics/claude-code-action@v1` by tag).
Limit: the history only covers merged PRs; PR #2 had many more workflow findings than these 3.

**Q4. Which merged PRs are similar (reuse)?**

```
$ qodo read pull-request similar --repo LSUDOKO/wright --similarity-top-k 3 --json \
    --query "GitHub Actions workflow triggered by a label that must be restricted to maintainers and fail closed (tax-approved label guard, pull_request_target)"
#16 ci: CodeQL code scanning
#2 chore: project foundation and validator spike
#14 feat: money, VAT breakdown and UBL builder
```

PR #2 holds `tax-guard.yml`, the other label-based guard. Checked: `tax-guard.yml:56-63` accepts
`tax-approved` only when the label's actor has `.permission == "admin"`. `agent.yml` uses
`.role_name` for admin/maintain (its comment says the legacy `permission` field reports maintain as
write). Both fail closed; the difference is deliberate (tax approval is admin-only).

## Verified facts vs assumptions

| Claim                                                                                                                                                                 | Status                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| agent.yml has no Qodo review/fix step                                                                                                                                 | Verified (grep + file read)                                                                                                               |
| PRs #18 and #20 lack `#` in "Closes"                                                                                                                                  | Verified (`gh pr view`)                                                                                                                   |
| agent.yml runs only from `main`; it has never run                                                                                                                     | Verified (`gh run list` → 404)                                                                                                            |
| Actions in agent.yml are tag-pinned, not SHA-pinned                                                                                                                   | Verified (file read)                                                                                                                      |
| Agent PRs opened with the Claude GitHub App identity will be distinguishable from the admin, so `tax-guard`'s admin check stops an agent approving its own tax change | **Assumption, not verified** (no run yet; on PR #14 the agent acted with the admin's own token and `tax-guard` could not tell them apart) |
| `qodo review` can run inside Actions (needs a Qodo credential in CI)                                                                                                  | **Unknown, not checked**                                                                                                                  |

## Resulting decision: revised work order (proposed text for issue #19)

Keep the delivered parts (coverage, rules-to-issues, trigger, retry limit). Add to the acceptance
criteria:

- `agent.yml`: before pushing, the agent runs `qodo review --ticket <issue URL>` on its uncommitted
  changes and fixes valid High/Medium findings per `docs/factory/quality-gate.md` (max 3 rounds);
  Low findings go into the PR body.
- After the PR opens, a follow-up job (or a second `ready-for-agent` run) reads the hosted review
  with `qodo read pr-review-session findings` and fixes valid findings on the same branch; when the
  limit is reached it adds `needs-human`.
- Pin every action in `agent.yml` by commit SHA (review history from #16).
- The PR body must contain `Closes #N` (with `#`); fix #18 and #20 now.
- Edge case to test on the first real run: an issue touching `src/tax/**` must stop at `tax-guard`
  and wait for a human label.

Kept the original approach for the trigger (label, maintainers only) and the retry limit: the
investigation found nothing better already in the repo, and `tax-guard.yml` uses the same pattern.

## Remaining questions

1. How does `qodo review` authenticate inside GitHub Actions (secret name, cost)? Needs the human.
2. Should the workflow wait for the hosted Qodo review, or should a second trigger pick it up?
3. Which identity will claude-code-action's PRs carry, and does `tax-guard` then reject a
   self-added `tax-approved`?

## Human steps

1. Paste the revised acceptance criteria above into issue #19 (keep the original text quoted).
2. Answer remaining questions 1 and 3.
3. Post the reply below in Discussion #8.

## Discussion reply (paste into Discussion #8)

```markdown
## Original work order

Ticket link and original wording: https://github.com/LSUDOKO/wright/issues/19 — "Close the Wrightshop loop: the official rules become the backlog, an agent implements a ticket when a human labels it, and coverage shows progress against the real validator." AC: `pnpm coverage` …; `pnpm rules-to-issues` …; "`.github/workflows/agent.yml` runs on `ready-for-agent`, skips cleanly without the secret, and escalates to `needs-human` after 2 failed attempts."
Proposed implementation, if any: PR https://github.com/LSUDOKO/wright/pull/20 (scripts done; the agent workflow written but never run). I investigated the unbuilt part: the agent loop and its first run.

## What I investigated

Questions I asked Codebase Wisdom: (1) where does the factory decide a PR closes its ticket, and in what format? (2) does the agent workflow run Qodo review and fix findings? (3) what have reviewers flagged in our workflows before? (4) which merged PRs are similar, so I can reuse their guards?
Useful findings and source references: agent.yml requires `Closes #N` (agent.yml:140 and its completion check), but our own PRs #18 and #20 wrote "Closes 17/19" without "#"; there is no Qodo step in agent.yml (only PULL_REQUEST_TEMPLATE.md:24 mentions qodo); review history on .github/workflows says pin actions by SHA (PR #16, accepted) and agent.yml still uses tags; PR #2's tax-guard.yml (lines 56-63) is the existing label guard to stay consistent with.
What I checked against the project: read agent.yml and tax-guard.yml; `gh pr view 18/20`; `gh run list --workflow agent.yml` → 404, the workflow is not on main and has never run.
Assumptions or suggestions I could not verify: that PRs from the Claude GitHub App will carry an identity tax-guard can tell apart from the admin (on PR #14 the agent used the admin's token); whether `qodo review` can authenticate inside GitHub Actions.

## Resulting decision

Revised ticket or implementation plan: add to #19: the agent runs `qodo review --ticket <issue>` before pushing and fixes valid High/Medium findings (max 3 rounds, Low into the PR body); a follow-up step reads the hosted review findings and fixes them or hands over with `needs-human`; pin all actions by SHA; PR bodies must use `Closes #N`; first real run must include a `src/tax` case that stops at tax-guard.
What changed and why—or why I kept the original approach: kept the label trigger and the 2-attempt limit (same pattern as tax-guard, nothing better in the repo). Added the Qodo loop because without it the agent's PR is never fixed automatically, which is the point of the ticket.
Remaining questions or blockers: Qodo credentials in CI; whether to wait for the hosted review or use a second trigger; the agent's identity versus the admin's for tax-guard.
```

## Update 2026-12-02: work order posted

The revised acceptance criteria were posted on issue #19: <https://github.com/LSUDOKO/wright/issues/19#issuecomment-7338691909>. #19 is closed by PR #20, so the work order was added as a comment rather than by rewriting the original text.
