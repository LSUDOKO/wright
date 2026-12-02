import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import { sampleInvoice } from "@/ubl/sample";
import { renderPdf } from "./render";

it("renders a one-page PDF and survives characters outside WinAnsi", async () => {
  const doc = sampleInvoice();
  doc.lines[0].name = "Design work 设计 ✓";
  const bytes = await renderPdf(doc);
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  const parsed = await PDFDocument.load(bytes);
  expect(parsed.getPageCount()).toBe(1);
  expect(parsed.getTitle()).toBe("Invoice NW-2026-0001");
});

it("adds pages for long invoices", async () => {
  const doc = sampleInvoice();
  doc.lines = Array.from({ length: 80 }, (_, i) => ({ ...doc.lines[0], name: `Line ${i + 1}` }));
  const parsed = await PDFDocument.load(await renderPdf(doc));
  expect(parsed.getPageCount()).toBeGreaterThan(1);
});

it("wraps long text by width instead of cutting it (Qodo e860877f, cfd6a5d6)", async () => {
  const { PDFDocument: D, StandardFonts } = await import("pdf-lib");
  const { wrap } = await import("./render");
  const font = await (await D.create()).embedFont(StandardFonts.Helvetica);
  const long = "Exempt under Article 44 of Council Directive 2006/112/EC ".repeat(4) + "W".repeat(60);
  const lines = wrap(font, long, 9, 200);
  expect(lines.length).toBeGreaterThan(3);
  expect(lines.every((l) => font.widthOfTextAtSize(l, 9) <= 200)).toBe(true);
  expect(lines.join(" ").replace(/\s+/g, "")).toBe(long.replace(/\s+/g, ""));
});
