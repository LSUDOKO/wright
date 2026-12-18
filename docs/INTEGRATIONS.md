# AI and tool disclosure

## Submitted runtime

| Provider/tool                     | Role                                           | Access and limits                                                          |
| --------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------- |
| Groq / `openai/gpt-oss-20b`       | Default source-backed invoice-field extraction | Verified Free-plan key required; one call/proposal, 1,800 output-token cap |
| Groq / `openai/gpt-oss-120b`      | Optional allowed model                         | Operator must verify free availability/quota; same call bound              |
| Synthetic fixture                 | Keyless UX/test run                            | Local deterministic data, zero inference; always labeled not live AI       |
| Zod                               | Strict model/output evidence schemas           | Local dependency, no AI calls                                              |
| Exact decimal/integer code        | Invoice amounts and VAT calculations           | Local deterministic code, no inference                                     |
| SaxonJS / CEN / Peppol Schematron | Official business-rule validation              | Local server computation, pinned artifact download/build                   |
| Next.js / React / pdf-lib         | UI, HTTP routes, PDF export                    | No paid model dependency                                                   |

`GROQ_PLAN=free` records the operator's declaration; the app cannot inspect account billing. The operator must not use paid credits/plans/premium subscriptions. Unknown token counts remain unknown. There is no runtime fallback to another provider or a developer coding agent.

Optional Clerk sign-in, Go/Postgres saving and Sentry are not required or active without configuration. Do not enable them merely to demonstrate the core founder workflow. Provider/host privacy and pricing must be reviewed independently.

## AI-assisted building

Qoder assisted the HETIC code/documentation adaptation; its model identifier and development token usage are not exposed/recorded here. The existing repository also records Claude Code coding assistance, Qodo reviews and other developer tooling. These are building/review tools, not submitted runtime model calls. Historical exact model/plan/usage details are incomplete and are not fabricated.

GitHub Actions, CodeQL, existing security/review integrations, Playwright/axe, Vitest/fast-check and KoSIT are development/test tools. Historical records and licenses are retained for honest reuse disclosure, not promoted as the HETIC agent itself.

See [README disclosure](../README.md#equal-access-ai--ai-disclosure-statement), [API](API.md), [Testing](TESTING.md), and [originality/reuse](../README.md#originality-and-reuse-disclosure).
