import { expect, test, type Page } from "@playwright/test";

async function approve(page: Page) {
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByText("Passes every EN 16931 and Peppol BIS 3.0 business rule.")).toBeVisible();
  await page.getByLabel("I checked the customer, agreed work, quantities, prices and identifiers.").check();
  await page
    .getByLabel("I confirm the VAT treatment from my records or adviser, not from AI.", { exact: true })
    .check();
  await page.getByRole("button", { name: "Approve reviewed invoice" }).click();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeEnabled();
}

async function sample(page: Page) {
  await page.getByRole("button", { name: "Load synthetic proposal (not live AI)", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Human checkpoint: challenge the proposal" })).toBeVisible();
}

async function applySample(page: Page) {
  await sample(page);
  await page.getByLabel("Your VAT treatment for these lines").selectOption("S");
  await page.getByLabel("Your confirmed VAT rate %").fill("21");
  await page.getByLabel("I confirm this VAT treatment from my own records or adviser, not from AI.").check();
  await page.getByRole("button", { name: "Apply reviewed proposal" }).click();
}

test("export requires validation and human approval, then XML, PDF and review evidence download", async ({
  page,
}) => {
  await page.goto("/new");
  await expect(page.getByText("1052.70")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Approve reviewed invoice" })).toBeDisabled();
  await approve(page);
  for (const [button, filename] of [
    ["Download XML", "invoice-NW-2026-0001.xml"],
    ["Download PDF", "invoice-NW-2026-0001.pdf"],
    ["Download review evidence", "invoice-NW-2026-0001-review.json"],
  ]) {
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: button, exact: true }).click(),
    ]);
    expect(file.suggestedFilename()).toBe(filename);
    if (button === "Download review evidence") {
      const stream = await file.createReadStream();
      const chunks = [];
      for await (const chunk of stream!) chunks.push(chunk);
      const record = JSON.parse(Buffer.concat(chunks).toString());
      expect(record.xmlSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(record.humanConfirmed).toEqual({ commercialFields: true, vatTreatment: true });
      expect(record.validation.valid).toBe(true);
    }
  }
});

test("a rejected proposal never changes the invoice and cannot bypass export gates", async ({ page }) => {
  await page.goto("/new");
  await sample(page);
  await expect(page.getByText("1052.70")).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply reviewed proposal" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Check with official rules" })).toBeDisabled();
  await page
    .getByLabel("What did you challenge or correct?")
    .fill("The agreed quantity is different; I reject this proposal.");
  await page.getByRole("button", { name: "Reject proposal", exact: true }).click();
  await expect(
    page.getByText("Proposal rejected. Your invoice was not changed.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("1052.70")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
});

test("synthetic full run uses human VAT, invalidates old approval and records corrections", async ({
  page,
}) => {
  await page.goto("/new");
  await approve(page);
  await applySample(page);
  await expect(page.getByText("484.00")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await expect(page.getByText("Passes every EN 16931 and Peppol BIS 3.0 business rule.")).toHaveCount(0);
  await page.getByLabel("Quantity", { exact: true }).first().fill("5");
  await expect(page.getByText("605.00")).toBeVisible();
  await approve(page);
  await expect(page.getByRole("button", { name: "Download PDF", exact: true })).toBeEnabled();
});

test("editing, reverting, reloading and resetting never restore old approval", async ({ page }) => {
  await page.goto("/new");
  await approve(page);
  await page.getByLabel("Quantity", { exact: true }).first().fill("20");
  await expect(page.getByText("1960.20")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await page.getByLabel("Quantity", { exact: true }).first().fill("10");
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await approve(page);
  await page.reload();
  await expect(page.getByText("1052.70")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await approve(page);
  await page.getByRole("button", { name: "Start again from the example" }).click();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
});

test("source changes and other-tab edits invalidate approval", async ({ page, context }) => {
  await page.goto("/new");
  await approve(page);
  await page.getByLabel("Agreed work terms").fill("Different agreed work terms.");
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await approve(page);
  const other = await context.newPage();
  await other.goto("/new");
  await other.getByLabel("Quantity", { exact: true }).first().fill("20");
  await expect(page.getByText("1960.20")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
});

test("a stale proposal cannot overwrite a manual edit", async ({ page }) => {
  await page.goto("/new");
  await sample(page);
  await page.getByLabel("Quantity", { exact: true }).first().fill("20");
  await page.getByLabel("Your VAT treatment for these lines").selectOption("S");
  await page.getByLabel("Your confirmed VAT rate %").fill("21");
  await page.getByLabel("I confirm this VAT treatment from my own records or adviser, not from AI.").check();
  await page.getByRole("button", { name: "Apply reviewed proposal" }).click();
  await expect(page.getByText("This proposal is stale", { exact: false })).toBeVisible();
  await expect(page.getByText("1960.20")).toBeVisible();
});

test("exemption without a reason and failed official validation both block export", async ({ page }) => {
  await page.goto("/new");
  await page.getByRole("combobox", { name: /^VAT$/ }).first().selectOption("E");
  await expect(page.getByText("Exemption reason is required (BR-E-10).").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await page.getByLabel("VAT exemption reason").fill("Synthetic exemption reason supplied by the founder");
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await page.route("**/api/validate", (route) =>
    route.fulfill({
      json: {
        ok: true,
        valid: false,
        documentType: "Invoice",
        failures: [
          {
            id: "BR-CO-15",
            severity: "error",
            message: "Synthetic validation failure",
            location: "/Invoice",
            layer: "EN16931",
          },
        ],
        ruleSets: ["synthetic test"],
        scope: "test",
        durationMs: 0,
      },
    }),
  );
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByText("Fails 1 business rule.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve reviewed invoice" })).toBeDisabled();
});

test("late validation for an edited invoice cannot restore a passing verdict", async ({ page }) => {
  await page.goto("/new");
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/validate", async (route) => {
    const response = await route.fetch();
    await held;
    await route.fulfill({ response });
  });
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByRole("button", { name: "Checking…", exact: true })).toBeVisible();
  await page.getByLabel("Number", { exact: true }).fill("NW-2026-0002");
  const response = page.waitForResponse("**/api/validate");
  release();
  await response;
  await expect(page.getByText("Passes every EN 16931 and Peppol BIS 3.0 business rule.")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await page.unroute("**/api/validate");
  await approve(page);
});

test("revalidation revokes approval even when the unchanged invoice passes again", async ({ page }) => {
  await page.goto("/new");
  await approve(page);
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await expect(page.getByText("Passes every EN 16931 and Peppol BIS 3.0 business rule.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Approve reviewed invoice" }).click();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeEnabled();
});

test("changing a confirmation during evidence hashing cancels approval", async ({ page }) => {
  await page.goto("/new");
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByText("Passes every EN 16931 and Peppol BIS 3.0 business rule.")).toBeVisible();
  await page.getByLabel("I checked the customer, agreed work, quantities, prices and identifiers.").check();
  const vat = page.getByLabel("I confirm the VAT treatment from my records or adviser, not from AI.", {
    exact: true,
  });
  await vat.check();
  await page.evaluate(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    Object.defineProperty(crypto.subtle, "digest", {
      configurable: true,
      value: (...args: Parameters<SubtleCrypto["digest"]>) =>
        new Promise<ArrayBuffer>((resolve) => {
          window.addEventListener(
            "release-digests",
            () => {
              void digest(...args).then(resolve);
            },
            { once: true },
          );
        }),
    });
  });
  await page.getByRole("button", { name: "Approve reviewed invoice" }).click();
  await expect(page.getByRole("button", { name: "Recording approval…", exact: true })).toBeVisible();
  await vat.uncheck();
  await page.evaluate(() => {
    window.dispatchEvent(new Event("release-digests"));
    Reflect.deleteProperty(crypto.subtle, "digest");
  });
  await expect(page.getByRole("button", { name: "Approve reviewed invoice" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await vat.check();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Approve reviewed invoice" }).click();
  await expect(page.getByRole("button", { name: "Download XML", exact: true })).toBeEnabled();
});

test("validator outage does not unlock export", async ({ page }) => {
  await page.goto("/new");
  await page.route("**/api/validate", (route) =>
    route.fulfill({
      status: 503,
      json: { ok: false, error: "Validator temporarily unavailable", busy: true },
    }),
  );
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByText("Validator temporarily unavailable")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF", exact: true })).toBeDisabled();
});
