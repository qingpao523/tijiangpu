/**
 * Safe BigNumber formatter supporting K / M / B / T / aa / ab / ac / ad / ae
 * to prevent mid-to-late game overflow or NaN glitches.
 */

const SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'aa',
  'ab',
  'ac',
  'ad',
  'ae',
  'af',
  'ag',
  'ah',
  'ai',
  'aj',
];

export function safeNumber(value: number): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) return 0;
  return Math.max(0, value);
}

export function formatBigNumber(raw: number, decimals = 2): string {
  const n = safeNumber(raw);
  if (n < 1000) {
    return Math.round(n).toString();
  }
  const tier = Math.floor(Math.log10(n) / 3);
  if (tier < SUFFIXES.length) {
    const scaled = n / Math.pow(10, tier * 3);
    const fixed = scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(decimals);
    return `${fixed.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}${SUFFIXES[tier]}`;
  }
  return n.toExponential(2).replace('+', '');
}

export function formatMeters(meters: number): string {
  const m = safeNumber(meters);
  if (m < 1) {
    return `${Math.round(m * 100)}cm`;
  }
  if (m < 100) {
    return `${m.toFixed(2)}m`;
  }
  if (m < 1000) {
    return `${m.toFixed(1)}m`;
  }
  return `${formatBigNumber(m, 2)}m`;
}
