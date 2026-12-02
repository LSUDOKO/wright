/**
 * AI fill: turns a plain-language description into draft fields for the editor.
 *
 * The model only proposes fields. It never sets totals or VAT amounts: those are computed by
 * src/tax from the lines, and the official rules still judge the built XML (AGENTS.md rules 1, 4).
 * Every proposed value is checked here before it reaches the draft.
 */
import { z } from "zod";
import { CURRENCIES } from "@/money/currency";
import { VAT_CATEGORIES, type VatCategory } from "@/tax/categories";
import type { InvoiceDoc, Line, Party } from "@/ubl/model";

export const MAX_PROMPT_CHARS = 2000;
export const UNIT_CODES = ["C62", "HUR", "DAY", "MON", "KGM"] as const;

const decimal = z.string().regex(/^\d+(\.\d+)?$/, "not a plain decimal");
const short = (max: number) => z.string().trim().max(max);

const LineSchema = z.object({
  name: short(200).min(1),
  quantity: decimal,
  unitCode: z.enum(UNIT_CODES),
  price: decimal,
  category: z.enum(Object.keys(VAT_CATEGORIES) as [VatCategory, ...VatCategory[]]),
  rate: decimal,
});

export const DraftPatchSchema = z.object({
  currency: z.enum(Object.keys(CURRENCIES) as [string, ...string[]]).optional(),
  buyer: z
    .object({
      name: short(200).optional(),
      street: short(200).optional(),
      city: short(100).optional(),
      postalZone: short(20).optional(),
      country: z
        .string()
        .regex(/^[A-Z]{2}$/)
        .optional(),
      vatId: short(30).optional(),
    })
    .optional(),
  lines: z.array(LineSchema).min(1).max(20).optional(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: short(500).optional(),
});

export type DraftPatch = z.infer<typeof DraftPatchSchema>;

export const SYSTEM_PROMPT = `You turn a short description of an invoice into JSON for an e-invoice editor.
Answer with one JSON object and nothing else. Use only these keys, and leave out any you cannot tell:
{
  "currency": ISO 4217 code, one of ${Object.keys(CURRENCIES).join(", ")},
  "buyer": { "name", "street", "city", "postalZone", "country" (ISO 3166-1 alpha-2), "vatId" },
  "lines": [ { "name", "quantity", "unitCode" (one of ${UNIT_CODES.join(", ")}: C62 piece, HUR hour, DAY day, MON month, KGM kilogram), "price" (net price per unit), "category" (S standard, Z zero rated, E exempt, AE reverse charge), "rate" (VAT percent; 0 for Z, E and AE) } ],
  "dueDate": "YYYY-MM-DD",
  "note": string
}
All numbers are strings of digits with an optional dot, like "85" or "12.50". Never compute totals or VAT amounts. Never invent a VAT number, address or price that the text does not give.`;

/** Checks the model's JSON. Returns the patch, or an error that is safe to show. */
export function parsePatch(content: string): { ok: true; patch: DraftPatch } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    return { ok: false, error: "The AI answer was not JSON. Try rephrasing." };
  }
  const r = DraftPatchSchema.safeParse(json);
  if (!r.success)
    return { ok: false, error: "The AI answer did not fit the invoice fields. Try rephrasing." };
  if (Object.keys(r.data).length === 0)
    return { ok: false, error: "No invoice details found in the text. Add the buyer or the lines." };
  // Z, E and AE carry a 0 % rate (BR-Z-05, BR-E-05, BR-AE-05); fix rather than reject.
  const lines = r.data.lines?.map((l) => (l.category === "S" ? l : { ...l, rate: "0" }));
  return { ok: true, patch: lines ? { ...r.data, lines } : r.data };
}

/**
 * Merges a patch into the draft. The seller (your own details) and numbering are never touched.
 * A differently named buyer starts from blank: the old buyer's address, VAT number and Peppol
 * address are never paired with a new name (the editor then asks for what is missing).
 */
export function applyPatch(doc: InvoiceDoc, patch: DraftPatch): InvoiceDoc {
  const given = Object.fromEntries(
    Object.entries(patch.buyer ?? {}).filter(([, v]) => v !== undefined && v !== ""),
  );
  const newBuyer = given.name !== undefined && given.name !== doc.buyer.name;
  const base: Party = newBuyer
    ? {
        name: "",
        street: "",
        city: "",
        postalZone: "",
        country: "",
        endpointId: "",
        endpointScheme: doc.buyer.endpointScheme,
      }
    : doc.buyer;
  return {
    ...doc,
    currency: patch.currency ?? doc.currency,
    dueDate: patch.dueDate ?? doc.dueDate,
    note: patch.note ?? doc.note,
    buyer: { ...base, ...given },
    lines: patch.lines ? patch.lines.map((l): Line => ({ ...l })) : doc.lines,
  };
}
