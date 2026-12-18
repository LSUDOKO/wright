import Image from "next/image";
import Link from "next/link";

function Arrow() {
  return (
    <span className="btn-arrow" aria-hidden="true">
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M4 10h11M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const facts = [
  {
    title: "Rules",
    body: "CEN EN 16931 and Peppol BIS Billing 3.0.21, from the official Schematron.",
    blue: false,
  },
  {
    title: "Your judgment",
    body: "Source-linked proposals, human-controlled VAT, and explicit approval before XML or PDF export.",
    blue: true,
  },
  { title: "Formats", body: "UBL 2.1 Invoice and CreditNote XML, plus a matching PDF.", blue: false },
  {
    title: "Privacy",
    body: "No account needed. Drafts stay in your browser. Live extraction sends source text to Groq; rule checks send XML to the app server. Use synthetic or redacted data.",
    blue: false,
  },
];

const principles = [
  {
    title: "Rule IDs, not vague errors",
    body: "Every rule failure names the official rule it breaks, like BR-CO-15.",
    tone: "paper",
  },
  {
    title: "Integer money, no float cents",
    body: "Amounts are whole minor units of the currency (cents, or whole yen), rounded in one place, so totals reconcile.",
    tone: "mustard",
  },
  {
    title: "Free-model workflow",
    body: "One bounded model call, checkable source excerpts, and no paid runtime fallback. A labeled synthetic sample works without a key.",
    tone: "paper",
  },
];

const rules = [
  {
    id: "BR-CO-10",
    label: "Line sums",
    text: "Sum of Invoice line net amount (BT-106) equals the sum of every line net amount (BT-131).",
    img: "/art/obj-receipt.webp",
    place: "md:mt-10",
  },
  {
    id: "BR-CO-15",
    label: "The grand total",
    text: "Total with VAT equals total without VAT plus the total VAT amount.",
    img: "/art/obj-magnifier.webp",
    place: "",
    star: true,
  },
  {
    id: "BR-S-08",
    label: "VAT breakdown",
    text: "Each standard-rated VAT group's taxable amount matches its lines, charges and allowances.",
    img: "/art/obj-invoice.webp",
    place: "md:mt-16",
  },
];

const ticker = [
  "BR-CO-10",
  "BR-CO-15",
  "BR-S-08",
  "BR-CO-09",
  "BR-E-10",
  "PEPPOL-EN16931-R001",
  "BR-CO-17",
  "UBL 2.1",
];

export default function Home() {
  return (
    <main>
      {/* ---------- Hero ---------- */}
      <section className="doodles-on-blue relative overflow-hidden pt-6 text-white">
        <div className="mx-auto flex max-w-6xl justify-between px-4 text-sm leading-snug font-bold sm:text-base">
          <p className="anim-rise">
            EN 16931 &amp;
            <br />
            Peppol e-invoicing
          </p>
          <p className="anim-rise d1 text-right">
            AI drafts. You decide.
            <br />
            Validation before export
          </p>
        </div>
        <div aria-hidden="true" className="parallax-slow">
          <p className="wordmark anim-wordmark mt-4 text-center text-[7.1vw] font-extrabold uppercase select-none">
            Invoicewright
          </p>
        </div>

        <div className="relative mx-auto -mt-[1.6vw] max-w-6xl px-3 sm:px-4">
          <div className="doodles-on-paper relative rounded-t-[2rem] border-2 border-b-0 border-[#111] px-5 pt-10 pb-16 text-[#111] sm:px-10">
            <p className="anim-rise d2 text-xl leading-[1.55] font-bold sm:-ml-16 sm:text-3xl">
              <span className="mark">Give founders time back.</span>
              <br />
              <span className="mark">Keep their judgment in charge.</span>
            </p>

            <div className="mx-auto mt-8 max-w-3xl text-center">
              <span className="anim-rise d2 inline-block bg-mustard px-3 py-1 text-xs font-bold">
                EN 16931 · Peppol BIS 3.0
              </span>
              <h1 className="anim-rise d3 mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
                Your first client. Your{" "}
                <span className="relative inline-block whitespace-nowrap">
                  final say
                  <svg
                    viewBox="0 0 300 90"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-4 -inset-y-3 h-[calc(100%+1.5rem)] w-[calc(100%+2rem)]"
                  >
                    <path
                      pathLength="1"
                      className="anim-draw"
                      d="M260 14C200-2 60 2 22 30c-30 24 10 50 110 52 90 2 170-14 160-44-8-24-90-30-170-22"
                      fill="none"
                      stroke="#2f5bd3"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{" "}
                on the invoice.
              </h1>
              <p className="anim-rise d4 mx-auto mt-6 max-w-[56ch] text-base leading-relaxed text-stone-800 sm:text-lg">
                Turn agreed work into source-backed invoice proposals. Challenge the agent, confirm VAT from
                your own records, and approve only after official business-rule validation. Nothing is sent to
                your client.
              </p>
              <div className="anim-rise d4 mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/new" className="btn-glass">
                  Create an invoice
                  <Arrow />
                </Link>
                <Link href="/validate" className="btn-glass btn-light">
                  Check an invoice
                  <Arrow />
                </Link>
              </div>
            </div>

            <div className="relative mx-auto mt-10 flex max-w-3xl items-end justify-center">
              <span className="absolute top-6 left-0 -rotate-6 bg-mustard px-3 py-1.5 text-sm font-extrabold sm:left-10">
                BR-CO-15 ✓
              </span>
              <svg
                viewBox="0 0 80 60"
                aria-hidden="true"
                className="absolute top-16 left-20 hidden h-14 w-20 sm:left-36 sm:block"
              >
                <path
                  d="M6 8c20-6 34 10 22 22-10 10-24-4-10-12 16-8 40 8 52 30M62 40l10 10 2-14"
                  fill="none"
                  stroke="#2f5bd3"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <Image
                src="/art/hero-stamp.webp"
                alt="A rubber stamp pressing a pass mark onto an invoice"
                width={320}
                height={320}
                priority
                className="anim-bob h-auto w-56 rounded-3xl sm:w-72"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Ticker ---------- */}
      <div className="overflow-hidden border-y-2 border-[#111] bg-mustard py-3" aria-hidden="true">
        <div className="marquee-track flex w-max gap-10 text-lg font-extrabold whitespace-nowrap">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i} className="flex items-center gap-10">
              {t}
              <span className="text-cobalt">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* ---------- About ---------- */}
      <section className="doodles-on-paper relative overflow-hidden py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-[1.2fr_1fr]">
          <h2 className="reveal text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
            A tool that sells <span className="mark">the proof,</span> not the template
          </h2>
          <div className="reveal space-y-5 text-lg leading-relaxed">
            <p>
              Invoicewright builds e-invoices from a form and checks them with the same business rules the
              official validators use. Every result names its rule, its severity and where in the XML it
              failed.
            </p>
            <p>
              It accelerates one founder task: preparing an invoice for agreed client work. AI extracts facts,
              deterministic code calculates money, and the founder makes commercial and tax decisions.
              Validation is not legal or tax certification.
            </p>
          </div>
        </div>

        <div className="relative mx-auto mt-14 grid max-w-6xl gap-6 px-4 sm:grid-cols-2 lg:max-w-4xl lg:pr-40">
          {facts.map((f) => (
            <div
              key={f.title}
              className={`tag reveal-swing ${f.blue ? "bg-cobalt text-white" : "bg-white text-cobalt-deep"}`}
            >
              <h3 className={`text-lg font-extrabold ${f.blue ? "text-white" : "text-[#111]"}`}>{f.title}</h3>
              <p className="mt-1 leading-snug font-semibold">{f.body}</p>
            </div>
          ))}
        </div>
        <Image
          src="/art/obj-invoice.webp"
          alt=""
          width={260}
          height={260}
          className="anim-bob pointer-events-none absolute top-1/2 right-[3vw] hidden h-auto w-56 rotate-6 rounded-3xl lg:block"
        />
      </section>

      {/* ---------- Principles ---------- */}
      <section className="doodles-on-paper pb-24">
        <div className="mx-auto max-w-6xl px-4 text-right">
          <h2 className="reveal text-4xl leading-[1.15] font-extrabold tracking-tight sm:text-6xl">
            Not a template.
            <br />
            <span className="mark">A validator.</span>
          </h2>
        </div>
        <div className="mt-10 max-w-3xl">
          <div className="torn-edge bg-cobalt" />
          <div className="grid gap-7 bg-cobalt px-4 py-10 sm:px-10">
            {principles.map((p, i) => (
              <div
                key={p.title}
                className={`tag reveal-swing max-w-xl ${i === 1 ? "sm:ml-40" : ""} ${p.tone === "mustard" ? "bg-mustard text-[#111]" : "bg-white text-cobalt-deep"}`}
              >
                <h3 className="text-xl font-extrabold text-[#111]">{p.title}</h3>
                <p className="mt-1 text-lg leading-snug font-semibold">{p.body}</p>
              </div>
            ))}
          </div>
          <div className="torn-edge flip bg-cobalt" />
        </div>
      </section>

      {/* ---------- Rules podium ---------- */}
      <section className="doodles-on-blue">
        <div className="torn-edge flip bg-paper" />
        <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 text-center text-white">
          <h2 className="reveal text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-6xl">
            <span className="mark-ink">Rules</span> it checks,
            <br />
            by name
          </h2>
          <p className="reveal mx-auto mt-5 max-w-[46ch] text-lg">
            Three of the totals rules a hand-made invoice most easily trips. One wrong cent is enough.
          </p>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {rules.map((r) => (
              <article key={r.id} className={`reveal ${r.place}`}>
                <div className="relative rounded-3xl border-2 border-[#111] bg-paper p-3 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.55)] transition-transform duration-300 hover:-translate-y-2 hover:-rotate-1">
                  <span className="absolute top-3 left-3 z-10 bg-mustard px-2 py-0.5 text-xs font-extrabold text-[#111]">
                    {r.label}
                  </span>
                  {r.star && (
                    <span className="absolute top-3 right-3 z-10 rotate-6 rounded-md border-2 border-cobalt px-2 text-lg font-extrabold text-cobalt">
                      Σ
                    </span>
                  )}
                  <Image src={r.img} alt="" width={400} height={400} className="h-auto w-full rounded-2xl" />
                </div>
                <h3 className="mt-5 text-3xl font-extrabold">{r.id}</h3>
                <p className="mx-auto mt-2 max-w-[30ch] leading-snug">{r.text}</p>
              </article>
            ))}
          </div>

          <div className="reveal mx-auto mt-20 max-w-4xl rounded-[2rem] border-2 border-[#111] bg-paper px-6 py-14 text-[#111]">
            <h2 className="text-3xl leading-[1.15] font-extrabold tracking-tight sm:text-5xl">
              Don&apos;t let <span className="mark-blue">one cent</span>
              <br />
              fail your invoice
            </h2>
            <p className="mx-auto mt-5 max-w-[44ch]">
              Build it here, or paste the XML you already have. Free and no account needed. Drafts stay in
              your browser; checked XML is validated on the server and not stored.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/new" className="btn-glass">
                Create an invoice
                <Arrow />
              </Link>
              <Link href="/validate" className="btn-glass btn-light">
                Check an invoice
                <Arrow />
              </Link>
            </div>
            <p className="mt-6 text-sm">Not legal or tax advice.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
