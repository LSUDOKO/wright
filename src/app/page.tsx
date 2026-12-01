export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Invoicewright</h1>
      <p className="text-neutral-600">
        E-invoices built by agents, approved by the official validator. The invoice editor is under
        construction; the validation API is live at <code>POST /api/validate</code>.
      </p>
      <p className="text-sm text-neutral-500">Not legal or tax advice.</p>
    </main>
  );
}
