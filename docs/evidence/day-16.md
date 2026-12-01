# Day 16: scan your repo with Arnica

**Status: INCOMPLETE.** Arnica needs an SSO sign-in and a GitHub App install approved by the
repository owner. The agent cannot sign in or approve an app install, so no scan has run. No
Arnica result is claimed below.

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
