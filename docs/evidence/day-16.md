# Day 16: scan your repo with Arnica

**Status: DONE (2026-12-02).** Arnica scanned the code on 2026-12-02. Arnica only connects to GitHub _organisation_ accounts, and `LSUDOKO/wright` is on a personal account, so the scan ran on the fork `invoicewright-org/wright` at the same commit as `main` (`fc82ab4`). The earlier INCOMPLETE text below is kept as history.

Not a substitute (listed only so nobody confuses them): the repo already runs GitHub CodeQL
(PR [#16](https://github.com/LSUDOKO/wright/pull/16), workflow `.github/workflows/codeql.yml`) and
Dependabot. Those are separate scanners; they do not complete this challenge.

Challenge text: Discussion #18 (`.cache/challenges/d18.md`).

## Human steps

1. Open <https://app.arnica.io/> and sign in with a supported SSO login.
2. **Admin → Integration → GitHub.com → Add**; choose the account `LSUDOKO` and only the repository
   `wright`; complete **Install & Authorize** (owner approval). Keep the scan-only setup.
3. Wait until the repository shows as analysed. Record branch (`main`), commit (currently
   `7352b61`), scan time and completion status. If it fails or is still running, record that,
   not an empty finding list.
4. Open the findings. If any: pick one, read the affected code or dependency, ask the coding agent
   to investigate it (give it the finding text and file path), and record severity and the decision
   (fix / investigate / dismiss with a reason). If none: record "none reported in the completed
   scan" with its scope.
5. If you fix something: tests, Qodo review on the fix commit, then the follow-up Arnica result.
6. Diagram: add "Arnica scan (dashboard, inspected by the maintainer)" next to CI in the
   ticket-to-main diagram; PR comments / Slack only as "planned" unless enabled.
7. Redact anything sensitive, fill the reply below, post it in Discussion #18.

## Discussion reply

```markdown
Core challenge status: INCOMPLETE
Repository (or a redacted identifier for a private project): https://github.com/LSUDOKO/wright
Repository ownership: personal account
Scan scope: repository, branch, commit where available: INCOMPLETE, no scan run yet (intended: LSUDOKO/wright, main)
Scan completion status and time: INCOMPLETE
Redacted screenshot or output showing completion and results: INCOMPLETE

Finding investigated (or “none reported in the completed scan”): INCOMPLETE
Arnica severity and affected code/dependency, if applicable: INCOMPLETE
What my coding agent helped inspect: INCOMPLETE
My decision and reason: INCOMPLETE

Optional fix, if made:

- Commit / PR: none
- Relevant tests and actual results: n/a
- Qodo review result or blocker: n/a
- Follow-up Arnica scan result or unresolved verification: n/a

Updated ticket-to-main diagram: INCOMPLETE (Arnica step to be added once a scan has actually run)
Optional Slack / Linear / Jira attempt and observed result: not attempted
Blocker, exact step and redacted error, if any: step 1, Arnica SSO sign-in and the GitHub App install need the repository owner; not done yet.
```

## Update 2026-12-02: the scan ran

- **Why a fork:** connecting the personal account failed with Arnica's message that it only supports organisation accounts. A free organisation `invoicewright-org` was created, and `gh repo fork LSUDOKO/wright --org invoicewright-org` made the fork. `gh api repos/invoicewright-org/wright/commits/main` returned `fc82ab4af656de051c57f9bece8fe6517f49ccbd`, the same as `LSUDOKO/wright` `main`.
- **Install:** Arnica GitHub Connector installed on `invoicewright-org` (the org has only this repo). Arnica showed "Integration added successfully".
- **Scan jobs (Arnica Admin > Jobs, 13:19–13:21 local, 2026-12-02):** Secrets Scan `wright#main` done (0 findings); IaC Scan done (0 findings); SAST Scan done (6 findings); SCA/License Scan done (42 findings); Inventory scan of `invoicewright-org/wright` done.

![Arnica integration added](img/day-16-arnica-integration.jpg)
![Arnica scan jobs](img/day-16-arnica-scan-jobs.jpg)

### SAST findings (6) and what was done

| Severity | Where                                  | Finding                                            | Action                                                                                                                           |
| -------- | -------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Medium   | `.github/workflows/ci.yml#L22`, `#L57` | GitHub Actions artipacked                          | Fixed in PR #44: `persist-credentials: false`                                                                                    |
| Medium   | `.github/workflows/codeql.yml#L22`     | artipacked                                         | Fixed in PR #44                                                                                                                  |
| Medium   | `.github/workflows/agent.yml#L97`      | artipacked                                         | Kept: the agent job pushes its branch; it runs only after a human adds `ready-for-agent`                                         |
| Medium   | `.github/workflows/tax-guard.yml#L7`   | Dangerous workflow trigger (`pull_request_target`) | Kept on purpose: runs from the base branch so a PR cannot edit the guard; never checks out PR code; `persist-credentials: false` |
| Low      | `src/validate/engine.ts#L70`           | Non-literal RegExp                                 | Fixed in PR #44: the `.` in the namespace prefix is escaped, with a test                                                         |

![Arnica SAST findings](img/day-16-arnica-sast.jpg)

### SCA / licence findings (42)

All visible High rows are licence findings, not vulnerabilities: the optional platform binaries `@img/sharp-*` and `@img/sharp-libvips-*` (pulled in by Next.js image optimisation) are LGPL-3.0-or-later. Invoicewright does not modify or statically link them; they are installed per platform as separate packages. Decision for the maintainer: accept (LGPL dynamic use) or set `images.unoptimized` and drop `sharp`. Recorded in `docs/HUMAN_TODO.md`.

![Arnica code risks](img/day-16-arnica-findings.jpg)
