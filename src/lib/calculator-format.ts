export type NumberMode = 'real' | 'complex' | 'polar';
export type Notation = 'decimal' | 'eng' | 'scientific';

export function formatNumber(value: number, notation: Notation, significantDigits = 13): string {
  if (value === 0) return '0';
  const digits = Math.max(2, Math.min(15, Math.round(significantDigits)));
  const rounded = Number(value.toPrecision(digits));
  if (notation === 'decimal') return rounded.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: digits });
  const exponent = notation === 'eng' ? Math.floor(Math.log10(Math.abs(rounded)) / 3) * 3 : Math.floor(Math.log10(Math.abs(rounded)));
  const mantissa = Number((rounded / 10 ** exponent).toPrecision(digits));
  return `${mantissa} × 10^${exponent}`;
}

export function formatResult(re: number, im: number, mode: NumberMode, notation: Notation, degrees: boolean, significantDigits = 13): string {
  if (mode === 'polar') {
    const magnitude = Math.hypot(re, im);
    const angle = magnitude === 0 ? 0 : Math.atan2(im, re) * (degrees ? 180 / Math.PI : 1);
    if (!degrees) {
      if (magnitude === 0) return '0';
      return `${formatNumber(magnitude, notation, significantDigits)} · e^(i · ${formatNumber(angle, notation, significantDigits)})`;
    }
    return `${formatNumber(magnitude, notation, significantDigits)} ∠ ${formatNumber(angle, notation, significantDigits)}${degrees ? '°' : ' rad'}`;
  }
  if (im === 0) return formatNumber(re, notation, significantDigits);
  const imaginary = `${formatNumber(Math.abs(im), notation, significantDigits)}i`;
  if (re === 0) return `${im < 0 ? '−' : ''}${imaginary}`;
  return `${formatNumber(re, notation, significantDigits)} ${im < 0 ? '−' : '+'} ${imaginary}`;
}
