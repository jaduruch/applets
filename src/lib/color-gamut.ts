// OKLCH -> Oklab -> linear sRGB. Gamut is checked before clipping or mapping.
// Conversion reference: https://www.w3.org/TR/css-color-4/#color-conversion-code
export function oklchToLinearSrgb(lightness: number, chroma: number, hue: number): [number, number, number] {
  const radians = hue * Math.PI / 180;
  const a = chroma * Math.cos(radians), b = chroma * Math.sin(radians);
  const l = (lightness + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (lightness - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (lightness - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621*l - 3.3077115913*m + .2309699292*s, -1.2684380046*l + 2.6097574011*m - .3413193965*s, -.0041960863*l - .7034186147*m + 1.707614701*s];
}
export function isOklchInSrgb(lightness: number, chroma: number, hue: number): boolean {
  const tolerance = 1e-7;
  return oklchToLinearSrgb(lightness, chroma, hue).every(channel => Number.isFinite(channel) && channel >= -tolerance && channel <= 1+tolerance);
}
