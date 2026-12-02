/**
 * The one rounding place (AGENTS.md rule 2). Every other module calls these functions.
 */
import type { Dec } from "./decimal";

/**
 * Rounds to `scale` decimals, half away from zero (commercial rounding: 0.125 -> 0.13,
 * -0.125 -> -0.13). The official rules allow this: BR-CO-17 accepts +/-1 currency unit
 * and PEPPOL-EN16931-R120 accepts 0.02 per line, and every total we write is an exact sum of
 * already-rounded amounts.
 */
export function round(d: Dec, scale: number): Dec {
  if (d.scale <= scale) return { units: d.units * 10n ** BigInt(scale - d.scale), scale };
  const div = 10n ** BigInt(d.scale - scale);
  const neg = d.units < 0n;
  const abs = neg ? -d.units : d.units;
  const q = (abs + div / 2n) / div;
  return { units: neg ? -q : q, scale };
}
