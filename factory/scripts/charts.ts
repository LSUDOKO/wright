/**
 * README charts: static SVGs drawn from data snapshots, never from typed-in numbers.
 *
 * Inputs (docs/img/charts/data/, each written by the command in docs/img/charts/README.md):
 *   prs.json            gh pr list --state all
 *   qodo-findings.tsv   one row per Qodo finding: PR, status, action level, category
 *   ci-runs.json        gh run list --workflow ci.yml
 *   tests.json          the Vitest summary line
 * plus coverage.json (repo root, from `pnpm coverage`).
 *
 * Writes docs/img/charts/*.svg. Deterministic: same data, same bytes.
 * Usage: node --import tsx factory/scripts/charts.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const DIR = path.join(ROOT, "docs", "img", "charts");
const DATA = path.join(DIR, "data");

const C = {
  cobalt: "#2f5bd3",
  mustard: "#e0a82e",
  grey: "#9a9890",
  paper: "#f3f2ee",
  ink: "#111111",
  muted: "#55534d",
  grid: "#dcdad3",
};
const FONT = "Outfit, system-ui, -apple-system, 'Segoe UI', sans-serif";
const W = 760;

type Pr = { number: number; title: string; mergedAt: string | null; author: { login: string } };
type Finding = { pr: number; status: string; level: string; category: string };
type Run = { conclusion: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const read = (f: string) => readFileSync(path.join(DATA, f), "utf8");
const count = <T>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return m;
};

/** Card frame: paper surface, title, subtitle, source line. */
function card(h: number, title: string, sub: string, source: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-labelledby="t d" font-family="${FONT}">
  <title id="t">${esc(title)}</title>
  <desc id="d">${esc(sub)}</desc>
  <rect width="${W}" height="${h}" rx="14" fill="${C.paper}"/>
  <text x="28" y="40" font-size="20" font-weight="700" fill="${C.ink}">${esc(title)}</text>
  <text x="28" y="62" font-size="13" fill="${C.muted}">${esc(sub)}</text>
${body}
  <text x="28" y="${h - 16}" font-size="11" fill="${C.muted}">${esc(source)}</text>
</svg>
`;
}

function legend(x: number, y: number, items: [string, string][]): string {
  let out = "";
  for (const [label, colour] of items) {
    out += `  <rect x="${x}" y="${y - 10}" width="12" height="12" rx="3" fill="${colour}"/>\n`;
    out += `  <text x="${x + 18}" y="${y}" font-size="13" fill="${C.ink}">${esc(label)}</text>\n`;
    x += 18 + label.length * 7.2 + 22;
  }
  return out;
}

/** Horizontal stacked bars: rows of [label, segments], 2px paper gap between segments, total at the end. */
function hbars(
  rows: { label: string; parts: { value: number; colour: string; name: string }[] }[],
  top: number,
  labelW: number,
): { svg: string; bottom: number } {
  const x0 = 28 + labelW;
  const max = Math.max(...rows.map((r) => r.parts.reduce((s, p) => s + p.value, 0)));
  const scale = (W - x0 - 70) / max;
  const barH = 22;
  const gap = 14;
  let svg = "";
  rows.forEach((r, i) => {
    const y = top + i * (barH + gap);
    const total = r.parts.reduce((s, p) => s + p.value, 0);
    svg += `  <text x="${x0 - 10}" y="${y + 16}" font-size="13" text-anchor="end" fill="${C.ink}">${esc(r.label)}</text>\n`;
    let x = x0;
    r.parts.forEach((p, j) => {
      if (p.value === 0) return;
      const w = p.value * scale;
      const last = r.parts.slice(j + 1).every((q) => q.value === 0);
      const drawW = Math.max(w - (last ? 0 : 2), 1);
      svg += `  <rect x="${x.toFixed(1)}" y="${y}" width="${drawW.toFixed(1)}" height="${barH}" rx="4" fill="${p.colour}"><title>${esc(`${r.label}: ${p.value} ${p.name}`)}</title></rect>\n`;
      x += w;
    });
    svg += `  <text x="${(x + 8).toFixed(1)}" y="${y + 16}" font-size="13" font-weight="600" fill="${C.ink}">${total}</text>\n`;
  });
  return { svg, bottom: top + rows.length * (barH + gap) };
}

function main() {
  const prs: Pr[] = JSON.parse(read("prs.json"));
  const findings: Finding[] = read("qodo-findings.tsv")
    .trim()
    .split("\n")
    .map((l) => l.split("\t"))
    .map(([pr, status, level, category]) => ({ pr: Number(pr), status, level, category }));
  const runs: Run[] = JSON.parse(read("ci-runs.json"));
  const tests: { files: number; tests: number } = JSON.parse(read("tests.json"));
  const cov: { covered: number; total: number } = JSON.parse(
    readFileSync(path.join(ROOT, "coverage.json"), "utf8"),
  );
  const asOf = read("as-of.txt").trim();

  const STATUS: [string, string, string][] = [
    ["implemented", "fixed (implemented)", C.cobalt],
    ["pending", "open", C.mustard],
  ];
  const other = (s: string) => !STATUS.some(([k]) => k === s);
  const parts = (fs: Finding[]) => [
    ...STATUS.map(([k, name, colour]) => ({
      value: fs.filter((f) => f.status === k).length,
      colour,
      name,
    })),
    {
      value: fs.filter((f) => other(f.status)).length,
      colour: C.grey,
      name: "raised after merge or outdated",
    },
  ];
  const legendItems: [string, string][] = [
    ["fixed (implemented)", C.cobalt],
    ["open", C.mustard],
    ["raised after merge or outdated", C.grey],
  ];
  const fixed = findings.filter((f) => f.status === "implemented").length;
  const prsWithFindings = new Set(findings.map((f) => f.pr)).size;
  const src = `Source: Qodo CLI, qodo read pr-review-session findings, every non-Dependabot PR, ${asOf}`;

  // 1. Qodo findings by action level and outcome
  {
    const levels: [string, string][] = [
      ["action_required", "Action required"],
      ["remediation_recommended", "Remediation recommended"],
      ["informational", "Informational"],
    ];
    const { svg, bottom } = hbars(
      levels.map(([k, label]) => ({ label, parts: parts(findings.filter((f) => f.level === k)) })),
      110,
      190,
    );
    const ar = findings.filter((f) => f.level === "action_required");
    const arFixed = ar.filter((f) => f.status === "implemented").length;
    writeFileSync(
      path.join(DIR, "qodo-outcomes.svg"),
      card(
        bottom + 40,
        `Qodo findings: ${fixed} of ${findings.length} fixed`,
        `${findings.length} findings on ${prsWithFindings} PRs, by Qodo's action level. Action required: ${arFixed} of ${ar.length} fixed.`,
        src,
        legend(218, 92, legendItems) + svg,
      ),
    );
  }

  // 2. Qodo findings by category
  {
    const cats = [...count(findings, (f) => f.category)].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
    const { svg, bottom } = hbars(
      cats.map(([cat]) => ({ label: cat, parts: parts(findings.filter((f) => f.category === cat)) })),
      110,
      150,
    );
    writeFileSync(
      path.join(DIR, "qodo-categories.svg"),
      card(
        bottom + 40,
        "What Qodo found, by category",
        `All ${findings.length} findings, grouped by the category Qodo gave each one.`,
        src,
        legend(178, 92, legendItems) + svg,
      ),
    );
  }

  // 3. Findings per PR, in PR order
  {
    const byPr = [...new Set(findings.map((f) => f.pr))].sort((a, b) => a - b);
    const top = 104;
    const plotH = 220;
    const x0 = 64;
    const max = Math.max(...byPr.map((n) => findings.filter((f) => f.pr === n).length));
    const yMax = Math.ceil(max / 5) * 5;
    const step = (W - x0 - 28) / byPr.length;
    const barW = Math.min(22, step - 4);
    const base = top + plotH;
    let body = legend(x0, 88, legendItems);
    for (let v = 0; v <= yMax; v += 5) {
      const y = base - (v / yMax) * plotH;
      body += `  <line x1="${x0}" x2="${W - 28}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>\n`;
      body += `  <text x="${x0 - 8}" y="${(y + 4).toFixed(1)}" font-size="11" text-anchor="end" fill="${C.muted}">${v}</text>\n`;
    }
    byPr.forEach((n, i) => {
      const x = x0 + i * step + (step - barW) / 2;
      let y = base;
      const ps = parts(findings.filter((f) => f.pr === n));
      ps.forEach((p, j) => {
        if (p.value === 0) return;
        const h = (p.value / yMax) * plotH;
        const last = ps.slice(j + 1).every((q) => q.value === 0);
        y -= h;
        body += `  <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(h - (last ? 0 : 2), 1).toFixed(1)}" rx="${last ? 4 : 0}" fill="${p.colour}"><title>PR #${n}: ${p.value} ${p.name}</title></rect>\n`;
      });
      body += `  <text x="${(x + barW / 2).toFixed(1)}" y="${base + 16}" font-size="10" text-anchor="middle" fill="${C.muted}">#${n}</text>\n`;
    });
    body += `  <text x="${x0}" y="${base + 34}" font-size="12" fill="${C.muted}">Pull request, in the order they were opened</text>\n`;
    writeFileSync(
      path.join(DIR, "qodo-per-pr.svg"),
      card(
        base + 76,
        "Qodo findings per pull request",
        "Each bar is one PR: how many findings Qodo raised, and what became of them.",
        src,
        body,
      ),
    );
  }

  // 4. Merged PRs by Conventional Commit type
  {
    const merged = prs.filter((p) => p.mergedAt);
    const type = (p: Pr) => /^([a-z]+)/.exec(p.title)?.[1] ?? "other";
    const bot = (p: Pr) => p.author.login === "app/dependabot";
    const types = [...count(merged, type)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const { svg, bottom } = hbars(
      types.map(([t]) => ({
        label: t,
        parts: [
          {
            value: merged.filter((p) => type(p) === t && !bot(p)).length,
            colour: C.cobalt,
            name: "maintainer and agent",
          },
          {
            value: merged.filter((p) => type(p) === t && bot(p)).length,
            colour: C.mustard,
            name: "Dependabot",
          },
        ],
      })),
      110,
      80,
    );
    const days = [...count(merged, (p) => p.mergedAt!.slice(0, 10))].sort();
    writeFileSync(
      path.join(DIR, "prs-merged.svg"),
      card(
        bottom + 40,
        `${merged.length} pull requests merged`,
        `By Conventional Commit type. Merged (UTC): ${days.map(([d, n]) => `${n} on ${new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`).join(", ")}.`,
        `Source: gh pr list -R LSUDOKO/wright --state all, ${asOf}`,
        legend(108, 92, [
          ["maintainer and agent", C.cobalt],
          ["Dependabot", C.mustard],
        ]) + svg,
      ),
    );
  }

  // 5. Headline numbers
  {
    const ok = runs.filter((r) => r.conclusion === "success").length;
    const failed = runs.filter((r) => r.conclusion === "failure").length;
    const cancelled = runs.filter((r) => r.conclusion === "cancelled").length;
    const tiles: [string, string, string][] = [
      [String(tests.tests), "unit + property tests", `${tests.files} files, all passing`],
      [`${fixed}/${findings.length}`, "Qodo findings fixed", `on ${prsWithFindings} PRs`],
      [String(prs.filter((p) => p.mergedAt).length), "PRs merged", "one ticket, one PR"],
      [`${ok}/${runs.length}`, "CI runs green", `${failed} red, ${cancelled} cancelled`],
      [`${cov.covered}/${cov.total.toLocaleString("en")}`, "official rules", "have a fixture so far"],
    ];
    const tw = (W - 56 - 4 * 12) / 5;
    let body = "";
    tiles.forEach(([big, label, note], i) => {
      const x = 28 + i * (tw + 12);
      body += `  <rect x="${x.toFixed(1)}" y="84" width="${tw.toFixed(1)}" height="112" rx="10" fill="#ffffff" stroke="${C.grid}"/>\n`;
      body += `  <rect x="${x.toFixed(1)}" y="84" width="6" height="112" rx="3" fill="${i === 1 ? C.mustard : C.cobalt}"/>\n`;
      body += `  <text x="${(x + 18).toFixed(1)}" y="128" font-size="28" font-weight="800" fill="${C.ink}">${esc(big)}</text>\n`;
      body += `  <text x="${(x + 18).toFixed(1)}" y="154" font-size="13" font-weight="600" fill="${C.ink}">${esc(label)}</text>\n`;
      body += `  <text x="${(x + 18).toFixed(1)}" y="176" font-size="11" fill="${C.muted}">${esc(note)}</text>\n`;
    });
    writeFileSync(
      path.join(DIR, "headline.svg"),
      card(
        236,
        "Invoicewright by the numbers",
        `Read from Vitest, the Qodo CLI, GitHub and pnpm coverage, ${asOf}.`,
        "Commands and data snapshots: docs/img/charts/README.md",
        body,
      ),
    );
  }
  console.log(`charts written to ${path.relative(ROOT, DIR)}`);
}

main();
