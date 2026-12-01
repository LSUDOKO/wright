/** The draft lives in localStorage only (no server storage). useSyncExternalStore-compatible. */
import type { InvoiceDoc } from "@/ubl/model";

const KEY = "invoicewright:draft:v1";
const listeners = new Set<() => void>();

export function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export const getSnapshot = () => localStorage.getItem(KEY);
export const getServerSnapshot = () => null;

export function parseDraft(raw: string | null): InvoiceDoc | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as InvoiceDoc;
    return d && Array.isArray(d.lines) && d.seller && d.buyer ? d : null;
  } catch {
    return null;
  }
}

export function saveDraft(doc: InvoiceDoc | null) {
  if (doc) localStorage.setItem(KEY, JSON.stringify(doc));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
