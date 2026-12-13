<script lang="ts">
  import InfoButton from './InfoButton.svelte';
  let expanded = $state(false);
  const ticks = [0, 60, 120, 180, 240, 300, 360];
  const channels = [
    { label: 'R', name: 'Red', color: '#e45858', values: [1, 1, 0, 0, 0, 1, 1] },
    { label: 'G', name: 'Green', color: '#43ac76', values: [0, 1, 1, 1, 0, 0, 0] },
    { label: 'B', name: 'Blue', color: '#5797ec', values: [0, 0, 0, 1, 1, 1, 0] }
  ];
</script>
<div class="theory-heading"><h2>From bars to LEDs</h2><InfoButton {expanded} controls="led-theory" label={expanded ? 'Hide LED theory' : 'Show LED theory'} onclick={() => expanded = !expanded} /></div>
<section id="led-theory" hidden={!expanded} aria-label="LED colour theory">
  <p>An RGB LED combines red, green and blue light. Changing the intensity of these three channels produces different colours. For sorting, a colour can be represented by a single number: its hue, H.</p>
  <p>Hue runs around the colour wheel: red at 0°, yellow at 60°, green at 120°, cyan at 180°, blue at 240° and magenta at 300°. At 360° it returns to red. Bubble sort compares neighbouring hue values and swaps them when they are out of order, arranging the colours into a spectrum.</p>
  <figure>
    <svg viewBox="0 0 640 430" role="img" aria-labelledby="rgb-title rgb-description">
      <title id="rgb-title">How RGB channels compose the hue spectrum</title>
      <desc id="rgb-description">At full HSV saturation and value, red is at full intensity from 0 to 60 degrees, falls to zero at 120, rises from 240 to 300, then stays full. Green rises from 0 to 60, stays full to 180, then falls to zero at 240. Blue rises from 120 to 180, stays full to 300, then falls to zero at 360.</desc>
      <defs><linearGradient id="led-hue-spectrum"><stop offset="0%" stop-color="#f00"/><stop offset="16.667%" stop-color="#ff0"/><stop offset="33.333%" stop-color="#0f0"/><stop offset="50%" stop-color="#0ff"/><stop offset="66.667%" stop-color="#00f"/><stop offset="83.333%" stop-color="#f0f"/><stop offset="100%" stop-color="#f00"/></linearGradient></defs>
      <text x="64" y="23" class="heading">RGB channel intensity</text>
      <text x="616" y="23" text-anchor="end" class="note">S = 100% · V = 100%</text>
      <rect x="64" y="43" width="552" height="22" rx="4" fill="url(#led-hue-spectrum)" />
      {#each channels as channel, row}
        {@const top = 95 + row * 100}
        <text x="18" y={top + 38} class="channel" fill={channel.color}>{channel.label}</text>
        <text x="49" y={top + 5} text-anchor="end" class="tick">1</text>
        <text x="49" y={top + 65} text-anchor="end" class="tick">0</text>
        {#each ticks as hue}<path d={`M${64 + hue / 360 * 552} ${top}v60`} class="grid" />{/each}
        <path d={`M64 ${top}h552M64 ${top + 60}h552`} class="grid" />
        <polyline points={channel.values.map((value, i) => `${64 + i * 92},${top + (1 - value) * 60}`).join(' ')} fill="none" stroke={channel.color} stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
      {/each}
      {#each ticks as hue}<text x={64 + hue / 360 * 552} y="386" text-anchor="middle" class="tick">{hue}°</text>{/each}
      <text x="340" y="416" text-anchor="middle" class="note">Hue H</text>
    </svg>
    <figcaption>Relative RGB intensities over one hue cycle. Straight ramps show how one channel fades while another stays at full intensity.</figcaption>
  </figure>
  <p>The diagram uses HSV with full saturation and value. In an 8-bit RGB representation, intensity 0–1 maps to channel values 0–255. These are colour-channel values, not a guarantee of equal perceived brightness.</p>
  <p class="reference">Reference: <a href="https://www.rapidtables.com/convert/color/hsv-to-rgb.html" target="_blank" rel="noopener noreferrer">HSV to RGB conversion (opens in a new tab)</a></p>
</section>
<style>
  .theory-heading { display: flex; align-items: center; gap: 12px; }
  h2 { font-size: 1.25rem; font-weight: 600; letter-spacing: -.025em; }
  section { padding-top: 8px; }
  p { font-size: .875rem; color: var(--muted); margin: 0 0 16px; }
  figure { margin: 24px 0; background: var(--surface); border-radius: 10px; padding: 16px; }
  svg { display: block; width: 100%; height: auto; }
  text { font-family: inherit; }
  .heading { fill: var(--text); font-size: 16px; font-weight: 600; }
  .note, .tick { fill: var(--muted); font-size: 14px; }
  .channel { font-size: 20px; font-weight: 600; }
  .grid { stroke: var(--line); stroke-width: 1; stroke-dasharray: 3 5; }
  figcaption { color: var(--muted); font-size: .8125rem; line-height: 1.6; margin-top: 12px; }
  .reference { font-size: .8125rem; }
  a { color: var(--accent); text-decoration: underline; }
  @media(max-width: 420px) { figure { padding: 8px; } }
</style>
