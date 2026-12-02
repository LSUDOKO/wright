# Roadmap

What comes next, in order. Each item is something the current code or evidence shows is missing.

## Factory

1. **Connect the Actions trigger.** Add the `CLAUDE_CODE_OAUTH_TOKEN` secret and the Claude GitHub
   App, so the `ready-for-agent` label starts `.github/workflows/agent.yml` without a human
   starting the CLI ([HUMAN_TODO](HUMAN_TODO.md) items 3–4).
2. **Grow rule coverage** from 9 of 1,144: run `pnpm rules-to-issues --apply` in batches and let the
   agent work them one ticket at a time, starting with the Peppol rules (0 of 165 today).
3. **Skip tickets KoSIT can never judge.** Rules that gate KoSIT's scenario choice (like BR-01)
   should be marked app-only when the issue is created, not found by a failed run.

## Product

4. **Fix the open VAT finding** for currencies without minor units (JPY): keep VAT at two decimals
   as BR-CO-17 asks. Needs the human `tax-approved` label.
5. **Deploy the account API** and turn on sign-in in production.
6. **Turn on Sentry** in production (DSNs).
7. **More VAT categories** (K, G, O, L, M) and allowances and charges at document level.
8. **Send over Peppol** through a certified access point partner. Invoicewright is not one today.
