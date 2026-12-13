export type NumberMode = 'real' | 'complex' | 'polar';
export type Notation = 'decimal' | 'eng' | 'scientific';

export function formatNumber(value: number, notation: Notation): string {
  if (value === 0) return '0';
  const rounded = Number(value.toPrecision(13));
  if (notation === 'decimal') return rounded.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 13 });
  const exponent = notation === 'eng' ? Math.floor(Math.log10(Math.abs(rounded)) / 3) * 3 : Math.floor(Math.log10(Math.abs(rounded)));
  const mantissa = Number((rounded / 10 ** exponent).toPrecision(13));
  return `${mantissa} × 10^${exponent}`;
}

export function formatResult(re: number, im: number, mode: NumberMode, notation: Notation, degrees: boolean): string {
  if (mode === 'polar') {
    const magnitude = Math.hypot(re, im);
    const angle = magnitude === 0 ? 0 : Math.atan2(im, re) * (degrees ? 180 / Math.PI : 1);
    return `${formatNumber(magnitude, notation)} ∠ ${formatNumber(angle, notation)}${degrees ? '°' : ' rad'}`;
  }
  if (im === 0) return formatNumber(re, notation);
  const imaginary = `${formatNumber(Math.abs(im), notation)}i`;
  if (re === 0) return `${im < 0 ? '−' : ''}${imaginary}`;
  return `${formatNumber(re, notation)} ${im < 0 ? '−' : '+'} ${imaginary}`;
}
