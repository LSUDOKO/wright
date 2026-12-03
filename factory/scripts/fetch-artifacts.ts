/**
 * Downloads the pinned validation artifacts listed in artifacts/artifacts.lock.json,
 * verifies each SHA-256, unzips them into artifacts/, and compiles the two Schematron
 * XSLTs (CEN EN 16931 + Peppol BIS 3.0) to SaxonJS SEF files.
 *
 * Usage:
 *   pnpm artifacts            # app artifacts (XSLT -> SEF)
 *   pnpm artifacts --oracle   # also the KoSIT validator jar (CI oracle)
 *
 * The artifacts are third-party material and are never committed (see THIRD_PARTY_NOTICES.md).
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";

type Artifact = {
  name: string;
  url: string;
  sha256: string;
  unzipTo?: string;
  saveAs?: string;
  oracleOnly?: boolean;
};

const ROOT = path.resolve(__dirname, "../..");
const DIR = path.join(ROOT, "artifacts");
const lock = JSON.parse(readFileSync(path.join(DIR, "artifacts.lock.json"), "utf8")) as {
  artifacts: Artifact[];
  xslt: { cen: string; peppol: string };
};
const wantOracle = process.argv.includes("--oracle");

// Only the release hosts the lock file points at; a URL anywhere else is refused before fetching.
const ALLOWED_HOSTS = new Set(["github.com", "raw.githubusercontent.com"]);

// Read a file in one call instead of existsSync + readFileSync, so nothing can change between the
// check and the read (CodeQL js/file-system-race). Returns undefined when the file is not there.
function readIfPresent(file: string): Buffer | undefined {
  try {
    return readFileSync(file);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw err;
  }
}

function sha256(buf: Uint8Array): string {
  return createHash("sha256").update(buf).digest("hex");
}

async function download(a: Artifact): Promise<Uint8Array> {
  const cache = path.join(DIR, ".download", `${a.name}-${a.sha256.slice(0, 12)}`);
  const cachedFile = readIfPresent(cache);
  if (cachedFile) {
    const cached = new Uint8Array(cachedFile);
    if (sha256(cached) === a.sha256) return cached;
  }
  const url = new URL(a.url);
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error(`${a.name}: refusing to download from ${url.origin}`);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${a.name}: HTTP ${res.status} for ${a.url}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  const got = sha256(buf);
  if (got !== a.sha256) {
    throw new Error(`${a.name}: SHA-256 mismatch. expected ${a.sha256}, got ${got}`);
  }
  mkdirSync(path.dirname(cache), { recursive: true });
  writeFileSync(cache, buf);
  return buf;
}

function extract(zip: Uint8Array, dest: string) {
  const files = unzipSync(zip);
  // Start clean so files dropped from a newer bundle cannot linger.
  rmSync(dest, { recursive: true, force: true });
  for (const [name, data] of Object.entries(files)) {
    if (name.endsWith("/")) continue;
    const target = path.resolve(dest, name);
    // Zip-slip guard: never write outside the destination folder.
    if (!target.startsWith(path.resolve(dest) + path.sep)) {
      throw new Error(`refusing to extract ${name} outside ${dest}`);
    }
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, data);
  }
}

function compileSef(xsltRel: string, sefName: string) {
  const xslt = path.join(DIR, xsltRel);
  const sef = path.join(DIR, "sef", sefName);
  mkdirSync(path.dirname(sef), { recursive: true });
  const xslt3 = path.join(ROOT, "node_modules", "xslt3", "xslt3.js");
  execFileSync(process.execPath, [xslt3, `-xsl:${xslt}`, `-export:${sef}`, "-nogo", "-relocate:on"], {
    stdio: ["ignore", "ignore", "inherit"],
  });
  console.log(`compiled ${path.relative(ROOT, sef)}`);
}

async function main() {
  for (const a of lock.artifacts) {
    if (a.oracleOnly && !wantOracle) continue;
    const buf = await download(a);
    if (a.unzipTo) extract(buf, path.join(DIR, a.unzipTo));
    if (a.saveAs) {
      mkdirSync(path.dirname(path.join(DIR, a.saveAs)), { recursive: true });
      writeFileSync(path.join(DIR, a.saveAs), buf);
    }
    console.log(`ok ${a.name} sha256=${a.sha256}`);
  }
  // Recompile when the XSLT paths or any app artifact hash change, or a SEF file is missing.
  const stamp = path.join(DIR, "sef", "STAMP");
  const want = JSON.stringify({
    xslt: lock.xslt,
    compiler: JSON.parse(readFileSync(path.join(ROOT, "node_modules", "xslt3", "package.json"), "utf8"))
      .version,
    sha256: lock.artifacts.filter((a) => !a.oracleOnly).map((a) => a.sha256),
  });
  const sefs = ["cen-ubl.sef.json", "peppol-ubl.sef.json"].map((f) => path.join(DIR, "sef", f));
  if (readIfPresent(stamp)?.toString("utf8") === want && sefs.every((f) => existsSync(f))) {
    console.log("SEF files up to date");
    return;
  }
  compileSef(lock.xslt.cen, "cen-ubl.sef.json");
  compileSef(lock.xslt.peppol, "peppol-ubl.sef.json");
  writeFileSync(stamp, want);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
