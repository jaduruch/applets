<script lang="ts">
  import RangeSlider from './RangeSlider.svelte';
  let { model }: { model: 'RGB' | 'HSL' | 'OKLCH' } = $props();
  type Point = [number, number, number];
  let a = $state(65), b = $state(55), c = $state(70);
  let yaw = $state(-0.6), tilt = $state(0.45);
  let drag: { x: number; y: number } | undefined;
  const cylindrical = $derived(model !== 'RGB');
  const labels = $derived(model === 'RGB' ? ['Red · X', 'Green · Y', 'Blue · Z'] : model === 'HSL' ? ['Hue · angle', 'Saturation · radius', 'Lightness · height'] : ['Hue · angle', 'Chroma · radius', 'Lightness · height']);
  function position(a: number, b: number, c: number): Point {
    if (!cylindrical) return [a / 50 - 1, b / 50 - 1, c / 50 - 1];
    const h = a * Math.PI / 180;
    return [Math.cos(h) * b / 100, Math.sin(h) * b / 100, c / 50 - 1];
  }
  function color(a: number, b: number, c: number) {
    return model === 'RGB' ? `rgb(${a}% ${b}% ${c}%)` : model === 'HSL' ? `hsl(${a} ${b}% ${c}%)` : `oklch(${c}% ${b * .004} ${a})`;
  }
  function project(p: Point) {
    const x = p[0] * Math.cos(yaw) - p[1] * Math.sin(yaw);
    const depth = p[0] * Math.sin(yaw) + p[1] * Math.cos(yaw);
    return { x: 250 + x * 122, y: 235 - (p[2] * Math.cos(tilt) - depth * Math.sin(tilt)) * 122, depth: depth * Math.cos(tilt) + p[2] * Math.sin(tilt) };
  }
  const samples = $derived(Array.from({ length: cylindrical ? 17 * 6 * 11 : 9 ** 3 }, (_, i) => {
    const av = cylindrical ? (i % 17) * 360 / 17 : (i % 9) * 12.5;
    const bv = cylindrical ? (Math.floor(i / 17) % 6) * 20 : (Math.floor(i / 9) % 9) * 12.5;
    const cv = cylindrical ? Math.floor(i / (17 * 6)) * 10 : Math.floor(i / 81) * 12.5;
    return { p: position(av, bv, cv), color: color(av, bv, cv) };
  }));
  const dots = $derived(samples.map(s => ({ ...project(s.p), color: s.color })).sort((a, b) => a.depth - b.depth));
  const selected = $derived(project(position(a, b, c)));
  const selectedColor = $derived(color(a, b, c));
  const edges: [Point, Point][] = $derived(cylindrical
    ? [-1, 0, 1].flatMap(z => Array.from({ length: 64 }, (_, i): [Point, Point] => [[Math.cos(i * Math.PI / 32), Math.sin(i * Math.PI / 32), z], [Math.cos((i + 1) * Math.PI / 32), Math.sin((i + 1) * Math.PI / 32), z]]))
    : [-1, 1].flatMap(x => [-1, 1].flatMap(y => [ [[x, y, -1], [x, y, 1]], [[x, -1, y], [x, 1, y]], [[-1, x, y], [1, x, y]] ] as [Point, Point][])));
  const axes: { start: Point; end: Point; label: string; color: string }[] = $derived(cylindrical ? [
    { start: [0, 0, -1], end: [0, 0, 1.35], label: 'L 100%', color: 'currentColor' },
    { start: [0, 0, -1], end: [1.35, 0, -1], label: model === 'HSL' ? 'S 100%' : 'C 0.4', color: 'currentColor' }
  ] : [
    { start: [-1,-1,-1], end: [1.45,-1,-1], label: 'X · R 100%', color: '#ef6464' },
    { start: [-1,-1,-1], end: [-1,1.45,-1], label: 'Y · G 100%', color: '#40b77b' },
    { start: [-1,-1,-1], end: [-1,-1,1.4], label: 'Z · B 100%', color: '#739cff' }
  ]);
  function move(e: PointerEvent) {
    if (!drag) return;
    yaw += (e.clientX - drag.x) * .01;
    tilt = Math.max(-1.3, Math.min(1.3, tilt + (e.clientY - drag.y) * .01));
    drag = { x: e.clientX, y: e.clientY };
  }
</script>

<article>
  <header><div><span class="eyebrow">{cylindrical ? 'Cylindrical coordinates' : 'Cartesian coordinates'}</span><h2>{model}</h2></div><span class="swatch" style:background={selectedColor}></span></header>
  <div class="viewport" role="img" aria-label={`Rotatable ${model} color model. Adjust the view using the sliders below the model.`}
    onpointerdown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; }}
    onpointermove={move} onpointerup={() => drag = undefined} onpointercancel={() => drag = undefined}>
    <svg viewBox="0 0 500 460" aria-hidden="true">
      {#each edges as [start, end]}{@const p = project(start)}{@const q = project(end)}<line x1={p.x} y1={p.y} x2={q.x} y2={q.y} class="grid" />{/each}
      {#each dots as dot}<circle cx={dot.x} cy={dot.y} r="3.8" fill={dot.color} opacity=".67" />{/each}
      {#each axes as axis}{@const p = project(axis.start)}{@const q = project(axis.end)}<line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={axis.color} stroke-width="1.5" /><text x={q.x} y={q.y - 10} fill={axis.color}>{axis.label}</text>{/each}
      <circle cx={selected.x} cy={selected.y} r="10" fill={selectedColor} stroke="var(--text)" stroke-width="3" />
    </svg>
    <span class="hint">Drag to rotate · {cylindrical ? 'Center: radius 0 · angle: 0–360°' : 'Origin: R 0% · G 0% · B 0%'}</span>
  </div>
  <div class="controls">
    <label>{labels[0]} <output>{a}{cylindrical ? '°' : '%'}</output><RangeSlider id={`${model}-a`} label={labels[0]} min={0} max={cylindrical ? 360 : 100} step={1} value={a} valueText={`${a}${cylindrical ? '°' : '%'}`} onvalue={value => a = value} /></label>
    <label>{labels[1]} <output>{model === 'OKLCH' ? (b * .004).toFixed(3) : `${b}%`}</output><RangeSlider id={`${model}-b`} label={labels[1]} min={0} max={100} step={1} value={b} valueText={model === 'OKLCH' ? (b * .004).toFixed(3) : `${b}%`} onvalue={value => b = value} /></label>
    <label>{labels[2]} <output>{c}%</output><RangeSlider id={`${model}-c`} label={labels[2]} min={0} max={100} step={1} value={c} valueText={`${c}%`} onvalue={value => c = value} /></label>
    <code>{selectedColor}</code>
    <details><summary>Adjust view</summary><label>Rotation<RangeSlider id={`${model}-yaw`} label="Rotation" min={-3.14} max={3.14} step={.01} value={yaw} onvalue={value => yaw = value} /></label><label>Tilt<RangeSlider id={`${model}-tilt`} label="Tilt" min={-1.3} max={1.3} step={.01} value={tilt} onvalue={value => tilt = value} /></label><button onclick={() => { yaw = -.6; tilt = .45; }}>Reset view</button></details>
  </div>
  <p class="note">{model === 'RGB' ? 'All three channels range from 0 to 100%. The points show additive color mixtures within the RGB cube.' : model === 'HSL' ? 'Hue runs around the central axis. Radius represents saturation, while height represents lightness from 0 to 100%.' : 'L is perceptual lightness, C is chroma, and H is hue. The model shows C from 0 to 0.4; this is not a fixed upper limit. Colors outside the display gamut are adjusted by the browser.'}</p>
</article>

<style>
  article { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; overflow: hidden; min-width: 0; }
  header { padding: 24px 24px 0; display: flex; justify-content: space-between; align-items: center; }
  h2 { font-size: 2rem; letter-spacing: -.05em; margin-top: 6px; }
  .eyebrow { font-size: .7rem; text-transform: uppercase; letter-spacing: .1em; color: var(--muted); }
  .swatch { width: 48px; height: 48px; border-radius: 50%; border: 1px solid var(--line); }
  .viewport { touch-action: none; cursor: grab; }
  .viewport:active { cursor: grabbing; }
  svg { width: 100%; display: block; overflow: hidden; }
  .grid { stroke: var(--muted); stroke-width: .7; opacity: .35; }
  text { font-size: 11px; text-anchor: middle; font-family: inherit; }
  .hint { display: block; text-align: center; color: var(--muted); font-size: .7rem; padding: 0 10px 20px; }
  .controls { padding: 0 24px; }
  label { display: block; font-size: .8rem; margin-bottom: 14px; }
  output { float: right; font-variant-numeric: tabular-nums; color: var(--muted); }
  code { display: block; padding: 12px; border-radius: 8px; background: var(--raised); font-size: .8rem; overflow-wrap: anywhere; }
  details { margin-top: 16px; font-size: .8rem; color: var(--muted); }
  summary { cursor: pointer; margin-bottom: 12px; }
  button { background: var(--raised); border: 1px solid var(--line); border-radius: 6px; padding: 6px 12px; }
  .note { padding: 20px 24px 24px; font-size: .8rem; color: var(--muted); }
</style>
