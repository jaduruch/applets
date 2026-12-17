export const colorModels = ['RGB', 'HSL', 'OKLCH', 'HWB', 'HSV'] as const;
export type ColorModel = typeof colorModels[number];

// H is in degrees; S, V and returned RGB channels are in the range 0–1.
export function hsvToRgb(hue: number, saturation: number, value: number): [number, number, number] {
  const h = ((hue % 360) + 360) % 360 / 60;
  const chroma = value * saturation;
  const x = chroma * (1 - Math.abs(h % 2 - 1));
  const offset = value - chroma;
  const channels = h < 1 ? [chroma,x,0] : h < 2 ? [x,chroma,0] : h < 3 ? [0,chroma,x] : h < 4 ? [0,x,chroma] : h < 5 ? [x,0,chroma] : [chroma,0,x];
  return channels.map(channel => channel + offset) as [number, number, number];
}
