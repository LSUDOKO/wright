import type { AiUsage, Proposal } from "./draft";

export const SAMPLE_SOURCE = `Approved work order (synthetic example)
Customer: Aurelia Bakery BV
Currency: EUR
Design work: 4 hours at 100.00 per hour.
Due date: 2026-12-31`;

export const SAMPLE_PROPOSAL: Proposal = {
  patch: {
    buyer: { name: "Aurelia Bakery BV" },
    currency: "EUR",
    lines: [{ name: "Design work", quantity: "4", unitCode: "HUR", price: "100.00" }],
    dueDate: "2026-12-31",
  },
  evidence: [
    { field: "buyer.name", quote: "Customer: Aurelia Bakery BV" },
    { field: "currency", quote: "Currency: EUR" },
    { field: "lines.0.name", quote: "Design work: 4 hours at 100.00 per hour." },
    { field: "lines.0.quantity", quote: "Design work: 4 hours at 100.00 per hour." },
    { field: "lines.0.unitCode", quote: "Design work: 4 hours at 100.00 per hour." },
    { field: "lines.0.price", quote: "Design work: 4 hours at 100.00 per hour." },
    { field: "dueDate", quote: "Due date: 2026-12-31" },
  ],
};

export const SAMPLE_USAGE: AiUsage = {
  mode: "sample",
  model: "deterministic synthetic fixture — not live AI",
  calls: 0,
  promptTokens: 0,
  completionTokens: 0,
};
