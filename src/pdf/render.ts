/** A plain, readable PDF of the invoice. Amounts come from src/tax/breakdown.ts, never recomputed. */
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { format, parseDec } from "@/money/decimal";
import { VAT_CATEGORIES } from "@/tax/categories";
import { totals } from "@/tax/breakdown";
import type { InvoiceDoc, Party } from "@/ubl/model";

const A4: [number, number] = [595.28, 841.89];
const M = 50;

/** Standard fonts only cover WinAnsi; anything else is shown as "?" instead of failing. */
function safe(font: PDFFont, s: string): string {
  return [...s]
    .map((ch) => {
      try {
        font.encodeText(ch);
        return ch;
      } catch {
        return "?";
      }
    })
    .join("");
}

export async function renderPdf(doc: InvoiceDoc): Promise<Uint8Array> {
  const t = totals(doc.lines, doc.currency);
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${doc.kind === "Invoice" ? "Invoice" : "Credit note"} ${doc.number}`);
  pdf.setProducer("Invoicewright");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage(A4);
  let y = A4[1] - M;
  const ink = rgb(0.11, 0.1, 0.09);
  const grey = rgb(0.42, 0.4, 0.38);

  const text = (s: string, x: number, size = 10, f = regular, color = ink) =>
    page.drawText(safe(f, s), { x, y, size, font: f, color });
  const right = (s: string, xRight: number, size = 10, f = regular) =>
    text(s, xRight - f.widthOfTextAtSize(safe(f, s), size), size, f);
  const newline = (h = 14) => {
    y -= h;
    if (y < M + 40) {
      page = pdf.addPage(A4);
      y = A4[1] - M;
    }
  };

  text(doc.kind === "Invoice" ? "Invoice" : "Credit note", M, 22, bold);
  right(doc.number, A4[0] - M, 12, bold);
  newline(18);
  right(`Issued ${doc.issueDate}${doc.dueDate ? `   Due ${doc.dueDate}` : ""}`, A4[0] - M, 9);
  newline(28);

  const partyBlock = (label: string, p: Party, x: number, startY: number) => {
    y = startY;
    text(label, x, 8, bold, grey);
    newline(13);
    for (const [i, line] of [
      p.name,
      p.street,
      `${p.postalZone} ${p.city}`.trim(),
      p.country,
      p.vatId ? `VAT ${p.vatId}` : "",
      `Peppol ${p.endpointScheme}:${p.endpointId}`,
    ]
      .filter(Boolean)
      .entries()) {
      text(line, x, 10, i === 0 ? bold : regular);
      newline(13);
    }
    return y;
  };
  const top = y;
  const yA = partyBlock("FROM", doc.seller, M, top);
  const yB = partyBlock("BILL TO", doc.buyer, A4[0] / 2, top);
  y = Math.min(yA, yB) - 10;
  text(`Buyer reference: ${doc.buyerReference}`, M, 9, regular, grey);
  if (doc.precedingInvoice) {
    newline(12);
    text(`Credits invoice ${doc.precedingInvoice}`, M, 9, regular, grey);
  }
  newline(26);

  const cols = { item: M, qty: 330, price: 410, vat: 470, net: A4[0] - M };
  const header = () => {
    text("Item", cols.item, 8, bold, grey);
    right("Qty", cols.qty, 8, bold);
    right("Unit price", cols.price, 8, bold);
    right("VAT", cols.vat, 8, bold);
    right(`Net (${doc.currency})`, cols.net, 8, bold);
    newline(6);
    page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.5, color: grey });
    newline(14);
  };
  header();
  doc.lines.forEach((l, i) => {
    text(l.name.length > 52 ? `${l.name.slice(0, 51)}...` : l.name, cols.item);
    right(`${format(parseDec(l.quantity))} ${l.unitCode}`, cols.qty);
    right(format(parseDec(l.price)), cols.price);
    right(l.category === "S" ? `${format(parseDec(l.rate))} %` : l.category, cols.vat);
    right(format(t.lineNets[i]), cols.net);
    newline(16);
  });
  newline(6);

  const sumRow = (label: string, value: string, f = regular) => {
    text(label, 330, 10, f);
    right(value, cols.net, 10, f);
    newline(15);
  };
  sumRow("Total without VAT", format(t.taxExclusive));
  for (const b of t.breakdown) {
    const label =
      b.category === "S"
        ? `VAT ${format(b.rate)} % on ${format(b.taxable)}`
        : `${VAT_CATEGORIES[b.category]} on ${format(b.taxable)}`;
    sumRow(label, format(b.tax));
  }
  sumRow(`Amount due (${doc.currency})`, format(t.payable), bold);

  const notes = [
    t.breakdown.some((b) => b.category === "AE")
      ? "Reverse charge: VAT to be accounted for by the buyer."
      : "",
    t.breakdown.some((b) => b.category === "E") && doc.exemptionReason
      ? `VAT exemption: ${doc.exemptionReason}`
      : "",
    doc.iban ? `Pay to IBAN ${doc.iban}, reference ${doc.number}.` : "",
    doc.note ?? "",
  ].filter(Boolean);
  if (notes.length) newline(10);
  for (const n of notes) {
    text(n.length > 100 ? `${n.slice(0, 99)}...` : n, M, 9, regular, grey);
    newline(13);
  }

  page = pdf.getPages()[pdf.getPageCount() - 1];
  y = M - 10;
  text(
    "Human-readable copy. The UBL XML is the legal e-invoice. Made with Invoicewright.",
    M,
    7,
    regular,
    grey,
  );
  return pdf.save();
}
