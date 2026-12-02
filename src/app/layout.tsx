import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Invoicewright: EN 16931 / Peppol e-invoices",
  description:
    "Create EN 16931 / Peppol BIS 3.0 e-invoices and check them against the official business rules.",
};

const nav = [
  { href: "/new", label: "New invoice" },
  { href: "/validate", label: "Check an invoice" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-stone-200 dark:border-stone-800">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="font-semibold tracking-tight">
              Invoicewright
            </Link>
            <nav className="flex gap-5 text-sm text-stone-600 dark:text-stone-400">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="hover:text-stone-900 dark:hover:text-stone-100">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-stone-200 text-sm text-stone-600 dark:border-stone-800 dark:text-stone-400">
          <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-6 sm:flex-row sm:justify-between">
            <p>Not legal or tax advice. Check requirements with your tax adviser.</p>
            <a
              href="https://github.com/LSUDOKO/wright"
              className="hover:text-stone-900 dark:hover:text-stone-100"
            >
              Source on GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
