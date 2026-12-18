/** The draft lives in localStorage only (no server storage). useSyncExternalStore-compatible. */
import { VAT_CATEGORIES } from "@/tax/categories";
import type { InvoiceDoc } from "@/ubl/model";

const KEY = "invoicewright:draft:v1";
const listeners = new Set<() => void>();
// Set once this tab has saved. When storage is blocked or full the draft stays here (this tab only,
// gone on reload) so the editor keeps working; `unsaved` marks edits storage does not hold.
let memory: string | null | undefined;
let unsaved = false;
let revision = 0;
export const getDraftRevision = () => revision;
export const getServerRevision = () => 0;

export function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    // e.key is null when another tab cleared all of storage.
    if (e.key !== KEY && e.key !== null) return;
    if (unsaved) return; // never replace edits that only exist in this tab
    memory = undefined; // another tab saved: read storage again
    revision++;
    cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSnapshot(): string | null {
  if (memory !== undefined) return memory;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
export const getServerSnapshot = () => null;

const isStr = (v: unknown): v is string => typeof v === "string";
const optStr = (v: unknown) => v === undefined || isStr(v);
const PARTY = ["name", "street", "city", "postalZone", "country", "endpointId", "endpointScheme"];
const LINE = ["name", "quantity", "unitCode", "price", "rate"];

function isParty(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const p = v as Record<string, unknown>;
  return PARTY.every((k) => isStr(p[k])) && optStr(p.vatId) && optStr(p.legalId);
}

function isLine(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const l = v as Record<string, unknown>;
  return LINE.every((k) => isStr(l[k])) && isStr(l.category) && Object.hasOwn(VAT_CATEGORIES, l.category);
}

/** A stored draft, or null when it is missing or not a complete InvoiceDoc (then the example is used). */
export function parseDraft(raw: string | null): InvoiceDoc | null {
  if (!raw) return null;
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!d || typeof d !== "object") return null;
  const ok =
    (d.kind === "Invoice" || d.kind === "CreditNote") &&
    ["number", "issueDate", "currency", "buyerReference"].every((k) => isStr(d[k])) &&
    ["dueDate", "precedingInvoice", "note", "exemptionReason", "iban"].every((k) => optStr(d[k])) &&
    isParty(d.seller) &&
    isParty(d.buyer) &&
    Array.isArray(d.lines) &&
    d.lines.every(isLine);
  return ok ? (d as InvoiceDoc) : null;
}

export function saveDraft(doc: InvoiceDoc | null) {
  revision++;
  memory = doc ? JSON.stringify(doc) : null;
  try {
    if (memory) localStorage.setItem(KEY, memory);
    else localStorage.removeItem(KEY);
    unsaved = false;
  } catch {
    unsaved = true;
    // Storage blocked or full: keep editing in memory; the draft is lost on reload.
  }
  listeners.forEach((l) => l());
}
