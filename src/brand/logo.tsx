// Invoicewright logo: an invoice sheet with a folded mustard corner and a "passes" check seal.
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" rx="16" fill="#2f5bd3" />
      <path
        d="M17 12h20l11 11v29a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2z"
        fill="#f3f2ee"
        stroke="#111"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M37 12v9a2 2 0 0 0 2 2h9"
        fill="#e0a82e"
        stroke="#111"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M21 26h11M21 32h16M21 38h9" stroke="#2f5bd3" strokeWidth="3" strokeLinecap="round" />
      <circle cx="44" cy="46" r="11" fill="#e0a82e" stroke="#111" strokeWidth="2.5" />
      <path
        d="M39 46l3.5 3.5L49.5 42"
        fill="none"
        stroke="#111"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
      <span className="text-lg font-extrabold tracking-tight">
        Invoice
        <span
          className={light ? "underline decoration-mustard decoration-4 underline-offset-4" : "text-cobalt"}
        >
          wright
        </span>
      </span>
    </span>
  );
}
