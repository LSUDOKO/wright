import { defineConfig } from "checkly";
import { Frequency } from "checkly/constructs";

// Synthetic monitoring of the deployed app (Day 20). Run the Checkly CLI from the repo root:
// `npx checkly test` (one-off run), `npx checkly deploy` (schedule it). Both need `npx checkly login`.
export default defineConfig({
  projectName: "Invoicewright",
  logicalId: "invoicewright-monitoring",
  repoUrl: "https://github.com/LSUDOKO/wright",
  checks: {
    activated: true,
    muted: false,
    // Two checks every 30 minutes stay well inside the free Hobby plan.
    frequency: Frequency.EVERY_30M,
    locations: ["eu-west-1"],
    tags: ["invoicewright", "production"],
    checkMatch: "__checks__/**/*.check.ts",
  },
  cli: {
    runLocation: "eu-west-1",
  },
});
