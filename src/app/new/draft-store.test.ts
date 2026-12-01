import { expect, it } from "vitest";
import { sampleInvoice } from "@/ubl/sample";
import { parseDraft } from "./draft-store";

it("keeps a complete draft and drops malformed ones (Qodo 92c027ff)", () => {
  const good = sampleInvoice();
  expect(parseDraft(JSON.stringify(good))).toEqual(good);
  const noNumber = { ...good, number: undefined }; // JSON drops it
  for (const bad of [
    "not json",
    "null",
    JSON.stringify(noNumber),
    JSON.stringify({ ...good, lines: [null] }),
    JSON.stringify({ ...good, lines: [{ ...good.lines[0], category: "X" }] }),
    JSON.stringify({ ...good, seller: { ...good.seller, name: 1 } }),
  ])
    expect(parseDraft(bad)).toBeNull();
});
