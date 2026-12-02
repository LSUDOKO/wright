# Day 13: teach your factory a new skill

**Status: DONE (2026-12-02).** The skill was used in a fresh headless Claude Code session with no shared context (details below). The earlier PARTIAL text is kept as history.

Challenge text: Discussion #15 (`.cache/challenges/d15.md`).

## The skill

- File: [`.claude/skills/validate-invoice/SKILL.md`](../../.claude/skills/validate-invoice/SKILL.md)
  (Claude Code project skill; Agent Skills format, `name: validate-invoice` matches the directory,
  `description` says when to use it).
- Procedure: validate one UBL Invoice/CreditNote with the repo's official rule sets and report the
  failed rule IDs: `pnpm artifacts` → POST to `/api/validate` (local `pnpm dev` or production) →
  compare with the stated expectation → for fixtures, `pnpm artifacts --oracle && pnpm oracle`
  (KoSIT layer) → save evidence, with "Not legal or tax advice".
- When it activates: a change touches generated XML (`src/ubl`, `src/tax`, `src/money`), a fixture
  under `fixtures/rules/` is added or changed, or someone asks whether an invoice is valid.
- Stop and ask: no file or no expectation; root not `Invoice`/`CreditNote`; rules outside Peppol
  BIS 3.0.21; an artifact checksum fails or Java is missing for the oracle step; possibly real data.
- No extra files: the skill uses existing scripts (`factory/scripts/fetch-artifacts.ts`,
  `factory/scripts/oracle.ts`) and the existing API route `src/app/api/validate/route.ts`.

## Dry run of every command in the skill (drafting session, not the fresh session)

Commit `7352b61` (`main`), 2026-12-01.

```
$ pnpm artifacts
ok kosit-bis-config sha256=399395de5f6240a76ccc5751e4ee9dd329e37f5f7cfe4ee5c93188294ce8cd68
ok en16931-ubl sha256=bf02a0e3f6cbe692a4a28e70be7bdcaded5612b4169b543e13d6cb4f33c29e92
compiled artifacts/sef/cen-ubl.sef.json
compiled artifacts/sef/peppol-ubl.sef.json
```

Local app (`next dev` on port 3123 for this run; the skill says port 3000), `curl … | jq` on the
one-cent-off fixture (an earlier variant of the skill's filter, without the `error` field), then a
non-UBL body without `jq`:

```
ok=true valid=false type=Invoice
BR-CO-15	error	EN16931	/Invoice
BR-CO-14	error	EN16931	/Invoice/TaxTotal
{"ok":false,"error":"Not a UBL Invoice or CreditNote document."}
HTTP 422
```

Production, exact command text from the skill (2026-12-01T23:19:58Z):

```
## fixtures/rules/BR-CO-14/valid.xml
ok=true valid=true type=Invoice error=null
## fixtures/rules/BR-61/invalid.xml
ok=true valid=false type=CreditNote error=null
BR-61	error	EN16931	/CreditNote/PaymentMeans
```

Layer 2 (`pnpm artifacts --oracle`, then `pnpm oracle`, Java 27):

```
ok   fixtures/rules/BR-61/invalid.xml  app=[BR-61] oracle=[BR-61] xsd=Y
ok   fixtures/rules/BR-CO-14/invalid.xml  app=[BR-CO-14,BR-CO-15] oracle=[BR-CO-14,BR-CO-15] xsd=Y
ok   fixtures/rules/BR-CO-14/valid.xml  app=[] oracle=[] xsd=Y
... (12 more ok lines)
15 documents, 0 problem(s)
```

What these trial runs (made while drafting) put into the skill: an `ok=false` response has no
`failures` array (see the non-UBL output above), so the skill's `jq` uses `.failures[]?` and also
prints `error`; and the failures come back BR-CO-15 before BR-CO-14, so the skill compares rule IDs
as a set, not by position. These are drafting choices, not a refinement after a fresh-session run.

## Human steps (the fresh-session run)

1. Pull the branch with the skill, `pnpm install`, then start a **new** Claude Code session in the
   repo root (`claude` in a new terminal; do not use `--continue`/`--resume`).
2. Check discovery: type `/skills` (or ask "which project skills do you have?") and confirm
   `validate-invoice` is listed. Screenshot it.
3. Invoke it explicitly on one real task, the BR-CO-14 fixture from PR #14:

   ```text
   /validate-invoice Validate fixtures/rules/BR-CO-14/invalid.xml locally. Expectation: it must fail BR-CO-14. It is a committed fixture, so also run the oracle step.
   ```

4. Check the transcript against the procedure: did it run `pnpm artifacts`, start `pnpm dev`,
   run the `curl … | jq` command, compare as a set, run `pnpm artifacts --oracle && pnpm oracle`,
   stop the dev server, and print "Not legal or tax advice"? Save the transcript excerpt.
5. If it skipped or misread a step, fix the wording in `SKILL.md`, retry that step, and record the
   before/after excerpt. Then fill in the reply below.

## Discussion reply (fresh-session fields are INCOMPLETE until the human run)

```markdown
## My skill

Project: Invoicewright (https://github.com/LSUDOKO/wright)
Recurring procedure and when it should activate: validate a UBL Invoice/CreditNote against the official EN 16931 + Peppol BIS 3.0.21 rules and report failed rule IDs; activates when generated XML changes (src/ubl, src/tax, src/money), when a fixture under fixtures/rules/ changes, or when someone asks if an invoice is valid.
SKILL.md link or full contents (plus any required small files): .claude/skills/validate-invoice/SKILL.md (no extra files; it uses the existing pnpm artifacts / pnpm oracle scripts and POST /api/validate)
Agent used and skill directory: Claude Code, .claude/skills/validate-invoice/
Required inputs/context and stop/request-input conditions: inputs: XML path, expectation (valid or rule IDs that must fail), local or production. Stops when the file or expectation is missing, the root is not Invoice/CreditNote, rules outside Peppol BIS 3.0.21 are needed, an artifact checksum fails, Java is missing for the oracle step, or the file may contain real data.

## My fresh-session run

One real task and code version/commit: INCOMPLETE (planned: fixtures/rules/BR-CO-14/invalid.xml from PR #14, must fail BR-CO-14)
How I confirmed this was a new session without the drafting conversation: INCOMPLETE
Exact invocation and evidence that the agent loaded the skill: INCOMPLETE (planned: /validate-invoice ...)
Actions/checks actually performed (transcript excerpt, commands or screenshots): INCOMPLETE
Expected result, actual result and saved output/artifact: expected valid=false with BR-CO-14 (and BR-CO-15) in both layers; actual INCOMPLETE

## What I refined

What the agent misunderstood, skipped or had to ask about: INCOMPLETE (fresh run not done yet).
Instruction changed, with before/after excerpt: INCOMPLETE. (While drafting, trial runs showed ok=false responses have no failures array and failures are not in a fixed order, so the skill uses `.failures[]?` and compares rule IDs as a set from the start.)
Retry of the affected step and its output: INCOMPLETE
If no change was needed, what I checked to establish that: INCOMPLETE

## My factory's verification

Qodo review result/link and reviewed code version, or blocker: INCOMPLETE, the skill is on branch docs/evidence-days-11-20; no PR or Qodo review yet.
What I verified myself: every command in the skill on commit 7352b61: pnpm artifacts, the curl|jq call locally and on production, pnpm oracle (15 documents, 0 problems).
Complete or incomplete, and why: INCOMPLETE, the fresh-session use has not been run yet.
If blocked, stopping point and missing input: a new Claude Code session started by me.
```

## Update 2026-12-02: fresh-session run

- Command: `claude -p "/validate-invoice Validate fixtures/rules/BR-CO-14/invalid.xml locally. Expectation: it must fail BR-CO-14." --setting-sources project --strict-mcp-config` (no `--resume`, no `--continue`; project settings only).
- Started 2026-12-02T07:48:33Z at commit `fc82ab4`. Session `f44a347e-0346-4faa-9c71-f58a670ce291`, 16 turns, exit 0.
- Result, quoted from the session's own output:

```
ok=true valid=false busy=null type=Invoice error=null
BR-CO-15	error	EN16931	/Invoice
BR-CO-14	error	EN16931	/Invoice/TaxTotal
HTTP 200
...
ok   fixtures/rules/BR-CO-14/invalid.xml  app=[BR-CO-14,BR-CO-15] oracle=[BR-CO-14,BR-CO-15] xsd=Y
21 documents, 0 problem(s)
```

- The session found the expectation held, explained the extra BR-CO-15 failure from the skill's reference results, ran the KoSIT oracle, and ended with "Not legal or tax advice."
- Two friction points it reported: it could not write `/tmp/validate.json` (sandbox) and piped curl into `jq` instead; it did not run `java -version` because that needed approval. Neither changed the result.
