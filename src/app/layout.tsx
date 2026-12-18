import type { Metadata } from "next";
import Link from "next/link";
import { JetBrains_Mono, Outfit } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Logo } from "@/brand/logo";
import { AccountNav } from "@/accounts/account-nav";
import { accountsEnabled } from "@/accounts/config";
import "./globals.css";

// Same type as the BoardLoop site: Outfit (variable 100-900) for text, JetBrains Mono for amounts and XML.
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Invoicewright: a founder invoice agent, with human judgment",
  description:
    "Turn agreed client work into source-backed invoice proposals. Review, validate and approve before exporting EN 16931 / Peppol XML and PDF.",
};

const nav = [
  { href: "/new", label: "New invoice" },
  { href: "/validate", label: "Check an invoice" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  const page = (
    <html lang="en" className={`${outfit.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="glass-bar sticky top-0 z-40">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
            <Link href="/" className="group" aria-label="Invoicewright home">
              <Logo />
            </Link>
            <nav className="flex items-center gap-2 text-sm font-semibold sm:gap-5">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="rounded-full px-2 py-1 hover:bg-white/70 hover:text-cobalt-deep"
                >
                  {n.label}
                </Link>
              ))}
              {accountsEnabled && <AccountNav />}
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="doodles-on-blue text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
            <Logo light />
            <p>Not legal or tax advice. Check requirements with your tax adviser.</p>
            <a
              href="https://github.com/LSUDOKO/wright"
              className="font-semibold underline underline-offset-4 hover:text-mustard"
            >
              Source on GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
  // Accounts are optional: without the env flags the app renders exactly as the anonymous version.
  return accountsEnabled ? <ClerkProvider telemetry={false}>{page}</ClerkProvider> : page;
}
