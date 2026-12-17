<script lang="ts">
  import { resolve } from '$app/paths';
  import { onDestroy } from 'svelte';
  import MatrixPlayground3D from '#lib/components/MatrixPlayground3D.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  import RangeSlider from '#lib/components/RangeSlider.svelte';
  import { determinant, inverse, power, transform, interpolate, type Matrix2, type Vector2 } from '#lib/matrix2.ts';

  let dimension = $state<2 | 3>(2);
  let threeD = $state<MatrixPlayground3D>();
  let matrix = $state<Matrix2>([1, .5, .25, 1]);
  let exponent = $state(1);
  let progress = $state(1);
  let angle = $state(30);
  let radius = $state(8);
  let point = $state<Vector2>([1, 2]);
  let gridMode = $state<'forward' | 'implicit'>('forward');
  let showOriginal = $state(true);
  let showSquare = $state(true);
  let autoFit = $state(true);
  let manualExtent = $state(6);
  let playing = $state(false);
  let frame = 0;
  let plot = $state<SVGSVGElement>();
  let dragging: string | undefined;
  const presets: { name: string; values: Matrix2 }[] = [
    { name: 'Identity', values: [1, 0, 0, 1] },
    { name: 'Shear', values: [1, 1, 0, 1] },
    { name: 'Stretch', values: [2, 0, 0, .5] },
    { name: 'Reflect', values: [-1, 0, 0, 1] },
    { name: 'Project', values: [1, 0, 0, 0] }
  ];
  const powered = $derived(power(matrix, exponent));
  const current = $derived(powered ? interpolate(powered, progress) : null);
  const mapping = $derived(current ? gridMode === 'forward' ? current : inverse(current) : null);
  const det = $derived(current ? determinant(current) : undefined);
  const transformedPoint = $derived(current ? transform(current, point) : null);
  const extent = $derived.by(() => {
    if (!autoFit || !mapping) return manualExtent;
    const size = Math.max(...mapping.map(Math.abs), .05);
    return Math.max(.25, size * 3.2);
  });
  const step = $derived(Math.max(extent > 1.3 ? 1 : .1, 10 ** Math.floor(Math.log10(extent / 3))));
  const ticks = $derived(Array.from({ length: Math.floor(extent / step) * 2 + 1 }, (_, i) => (i - Math.floor(extent / step)) * step));
  const indices = $derived(Array.from({ length: 2 * radius + 1 }, (_, i) => i - radius));
  const e1 = $derived(mapping ? transform(mapping, [1, 0]) : [0, 0] as Vector2);
  const e2 = $derived(mapping ? transform(mapping, [0, 1]) : [0, 0] as Vector2);
  const canDragBasis = $derived(exponent === 1 && progress === 1 && gridMode === 'forward');
  const trace = $derived(current ? current[0] + current[3] : 0);
  const discriminant = $derived(det === undefined ? 0 : trace * trace - 4 * det);
  const eigenvalues = $derived(discriminant >= 0 ? `${fmt((trace + Math.sqrt(discriminant)) / 2)}, ${fmt((trace - Math.sqrt(discriminant)) / 2)}` : `${fmt(trace / 2)} ± ${fmt(Math.sqrt(-discriminant) / 2)}i`);
  function fmt(value: number) { return Number(value.toPrecision(5)).toString(); }
  function screen([x, y]: Vector2): Vector2 { return [350 + x * 310 / extent, 350 - y * 310 / extent]; }
  function path(points: Vector2[]) { return points.map((point, i) => `${i ? 'L' : 'M'}${screen(point).join(',')}`).join(' ') + ' Z'; }
  function mapped(point: Vector2): Vector2 { return mapping ? transform(mapping, point) : point; }
  function setEntry(index: number, value: number | undefined) {
    if (value === undefined || !Number.isFinite(value)) return;
    stop();
    matrix[index] = Math.max(-5, Math.min(5, value));
  }
  function choose(values: Matrix2) {
    stop(); matrix = [...values]; progress = 1; exponent = 1;
    gridMode = 'forward'; autoFit = true;
  }
  function rotate() {
    const fixedExtent = extent;
    const radians = angle * Math.PI / 180;
    choose([Math.cos(radians), -Math.sin(radians), Math.sin(radians), Math.cos(radians)]);
    manualExtent = fixedExtent;
    autoFit = false;
  }
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; playing = false; }
  function animate() {
    if (playing) { stop(); return; }
    progress = 0; playing = true;
    const start = performance.now();
    function update(now: number) {
      progress = Math.min(1, (now - start) / 2200);
      if (progress < 1) frame = requestAnimationFrame(update); else playing = false;
    }
    frame = requestAnimationFrame(update);
  }
  function reset() { choose([1, .5, .25, 1]); point = [1, 2]; angle = 30; radius = 8; showOriginal = true; showSquare = true; manualExtent = 6; }
  function world(event: PointerEvent): Vector2 {
    const ctm = plot?.getScreenCTM();
    if (!ctm) return [0, 0];
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    return [(p.x - 350) * extent / 310, (350 - p.y) * extent / 310];
  }
  function move(event: PointerEvent) {
    if (!dragging) return;
    const [x, y] = world(event).map(value => Math.round(value * 20) / 20);
    if (dragging === 'point') point = [x, y];
    else if (canDragBasis) {
      autoFit = false;
      if (dragging === 'e1') { setEntry(0, x); setEntry(2, y); }
      else { setEntry(1, x); setEntry(3, y); }
    }
  }
  onDestroy(stop);
</script>

<svelte:head><title>Matrix playground · Interactive applets</title><meta name="description" content="Explore 2×2 and 3×3 matrices, transformed grids, powers and rotations in an interactive linear algebra playground." /></svelte:head>
<main class="playground">
  <nav><a href={resolve('/')}>← All applets</a><ThemeToggle /></nav>
  <header><div><span class="eyebrow">Linear algebra, made visible</span><h1>Matrix playground.</h1></div><div class="header-actions"><div class="dimension-switch" role="group" aria-label="Graph dimension"><button class:active={dimension===2} aria-pressed={dimension===2} onclick={() => dimension=2}>2D</button><button class:active={dimension===3} aria-pressed={dimension===3} onclick={() => { stop(); dimension=3; }}>3D</button></div><button class="reset" onclick={() => dimension===3 ? threeD?.reset() : reset()}>Reset playground ↺</button></div></header>
  {#if dimension===3}<MatrixPlayground3D bind:this={threeD} />{:else}
  <div class="workspace">
    <aside class="controls" aria-label="Matrix controls">
      <section><div class="section-title"><h2>Transformation</h2><span>2 × 2</span></div>
        <div class="matrix-editor"><span>A =</span><div class="brackets"><div class="entries">{#each matrix as value, index}<input aria-label={`Matrix A row ${Math.floor(index / 2) + 1} column ${index % 2 + 1}`} type="number" min="-5" max="5" step=".05" {value} oninput={event => setEntry(index, event.currentTarget.valueAsNumber)} />{/each}</div></div></div>
        <div class="coefficient-sliders">{#each ['a', 'b', 'c', 'd'] as name, index}<div class="coefficient"><label for={`matrix-${name}`}>{name} <output>{fmt(matrix[index])}</output></label><RangeSlider id={`matrix-${name}`} label={`Matrix coefficient ${name}`} min={-5} max={5} step={.05} value={matrix[index]} onvalue={value => setEntry(index, value)} /></div>{/each}</div>
        <div class="presets">{#each presets as preset}<button onclick={() => choose(preset.values)}>{preset.name}</button>{/each}</div>
      </section>
      <section><h2>Rotation</h2><label for="matrix-angle">Angle <output>{angle}°</output></label><RangeSlider id="matrix-angle" label="Rotation angle in degrees" min={-180} max={180} step={1} value={angle} valueText={`${angle} degrees`} onvalue={value => { angle = value; rotate(); }} /><p class="small">Counterclockwise rotation. Moving this slider replaces A with a rotation matrix.</p></section>
      <section><h2>Matrix power</h2><label for="matrix-power">M = A<sup>n</sup> <output>n = {exponent}</output></label><RangeSlider id="matrix-power" label="Integer matrix exponent" min={-5} max={5} step={1} value={exponent} onvalue={value => { stop(); exponent = value; progress = 1; }} />
        <div class="animation-heading"><label for="matrix-progress">Transformation progress</label><button class="play" disabled={!powered} onclick={animate}>{playing ? 'Ⅱ Pause' : '▷ Animate'}</button></div><RangeSlider id="matrix-progress" label="Transformation progress" min={0} max={1} step={.01} value={progress} valueText={`${Math.round(progress * 100)} percent`} onvalue={value => { stop(); progress = value; }} /><p class="small">Interpolates from I to A<sup>n</sup>. Negative powers use the inverse.</p>
      </section>
      <section><h2>Point P</h2><div class="point-inputs"><label>x<input type="number" step=".1" value={point[0]} oninput={event => { const n = event.currentTarget.valueAsNumber; if (Number.isFinite(n)) point[0] = n; }} /></label><label>y<input type="number" step=".1" value={point[1]} oninput={event => { const n = event.currentTarget.valueAsNumber; if (Number.isFinite(n)) point[1] = n; }} /></label></div><p class="point-result">MP = {transformedPoint ? `(${fmt(transformedPoint[0])}, ${fmt(transformedPoint[1])})` : 'undefined'}</p></section>
    </aside>

    <div class="visual-column">
      <section class="graph-panel" aria-label="Interactive coordinate plane">
        <div class="graph-toolbar"><div class="view-modes" role="group" aria-label="Grid mapping"><button class:active={gridMode === 'forward'} aria-pressed={gridMode === 'forward'} onclick={() => gridMode = 'forward'}>Mv</button><button class:active={gridMode === 'implicit'} aria-pressed={gridMode === 'implicit'} onclick={() => gridMode = 'implicit'}>Mx = k</button></div><span>{gridMode === 'forward' ? 'Transformed grid' : 'Implicit grid · inverse mapping'}</span></div>
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions (The plot supports pointer dragging; every value also has a labeled input.) -->
        <svg bind:this={plot} viewBox="0 0 700 700" role="img" aria-label="Matrix transformation. Use the labeled controls to change the matrix and point, or drag the colored handles."
          onpointerdown={event => { const target = event.target as SVGElement; dragging = target.dataset.drag; if (dragging) { if (dragging !== 'point') { manualExtent = extent; autoFit = false; } event.currentTarget.setPointerCapture(event.pointerId); } }} onpointermove={move} onpointerup={() => dragging = undefined} onpointercancel={() => dragging = undefined}>
          <defs><marker id="matrix-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="#e87979" /></marker><marker id="matrix-arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="#75a9ed" /></marker><clipPath id="matrix-clip"><rect width="700" height="700" /></clipPath></defs>
          <g clip-path="url(#matrix-clip)">
            {#if showOriginal}{#each ticks as tick}{@const p = screen([tick, tick])}<line x1={p[0]} y1="0" x2={p[0]} y2="700" class="original-grid" /><line x1="0" y1={p[1]} x2="700" y2={p[1]} class="original-grid" />{/each}{/if}
            <line x1="0" y1="350" x2="700" y2="350" class="world-axis" /><line x1="350" y1="0" x2="350" y2="700" class="world-axis" />
            {#each ticks.filter(tick => tick !== 0) as tick}{@const p = screen([tick, tick])}<text x={p[0]} y="367" text-anchor="middle" class="tick">{fmt(tick)}</text><text x="342" y={p[1] + 4} text-anchor="end" class="tick">{fmt(tick)}</text>{/each}
            {#if mapping}
              {#each indices as index}{@const a = screen(mapped([index, -radius]))}{@const b = screen(mapped([index, radius]))}{@const c = screen(mapped([-radius, index]))}{@const d = screen(mapped([radius, index]))}<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} class="transformed-grid" /><line x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} class="transformed-grid" />{/each}
              {#if showSquare}<path d={path([[0,0], [1,0], [1,1], [0,1]])} class="original-square" /><path d={path([[0,0], e1, [e1[0]+e2[0], e1[1]+e2[1]], e2])} class="mapped-square" />{/if}
              {@const x = screen(e1)}{@const y = screen(e2)}
              <line x1="350" y1="350" x2={x[0]} y2={x[1]} class="basis basis-x" marker-end="url(#matrix-arrow-red)" /><line x1="350" y1="350" x2={y[0]} y2={y[1]} class="basis basis-y" marker-end="url(#matrix-arrow-blue)" />
              <circle cx={x[0]} cy={x[1]} r="10" class="handle basis-x" class:draggable={canDragBasis} data-drag={canDragBasis ? 'e1' : undefined} /><circle cx={y[0]} cy={y[1]} r="10" class="handle basis-y" class:draggable={canDragBasis} data-drag={canDragBasis ? 'e2' : undefined} />
              <text x={x[0]+14} y={x[1]-14} class="basis-label" fill="#e87979">{gridMode === 'forward' ? 'Me₁' : 'M⁻¹e₁'}</text><text x={y[0]+14} y={y[1]-14} class="basis-label" fill="#75a9ed">{gridMode === 'forward' ? 'Me₂' : 'M⁻¹e₂'}</text>
            {/if}
            {#each [screen(point)] as p}<circle cx={p[0]} cy={p[1]} r="7" class="point-original draggable" data-drag="point" /><text x={p[0]+12} y={p[1]-12} class="point-label">P</text>
            {#if transformedPoint}{@const q = screen(transformedPoint)}<line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} class="point-trail" /><circle cx={q[0]} cy={q[1]} r="6" class="point-transformed" /><text x={q[0]+12} y={q[1]+20} class="point-label">MP</text>{/if}
            {/each}
            <text x="684" y="340" class="tick">x</text><text x="360" y="20" class="tick">y</text>
          </g>
        </svg>
        {#if !mapping}<p class="graph-notice">{!powered ? 'This matrix has no stable inverse. Choose a nonnegative power or change A.' : 'M is singular: the implicit grid has no inverse. Switch to Mv to see the collapsed grid.'}</p>{/if}
        <div class="graph-footer"><span><i class="red"></i> First basis vector</span><span><i class="blue"></i> Second basis vector</span><span><i class="mint"></i> Unit square</span></div>
      </section>

      <section class="view-controls"><div class="checks"><label><input type="checkbox" bind:checked={showOriginal} /> Original grid</label><label><input type="checkbox" bind:checked={showSquare} /> Unit square</label><label><input type="checkbox" bind:checked={autoFit} /> Auto fit</label></div><div class="view-sliders"><div><label for="matrix-radius">Grid radius <output>{radius}</output></label><RangeSlider id="matrix-radius" label="Grid radius" min={2} max={20} step={1} value={radius} onvalue={value => radius = value} /></div><div><label for="matrix-zoom">View extent <output>±{fmt(extent)}</output></label><RangeSlider id="matrix-zoom" label="View extent" min={.5} max={20} step={.1} value={Math.min(20, extent)} onvalue={value => { autoFit = false; manualExtent = value; }} /></div></div></section>
      <section class="readout"><div><span>Current M</span>{#if current}<div class="mini-matrix brackets"><span>{fmt(current[0])}</span><span>{fmt(current[1])}</span><span>{fmt(current[2])}</span><span>{fmt(current[3])}</span></div>{:else}<strong>Undefined</strong>{/if}</div><div><span>det(M)</span><strong>{det === undefined ? '—' : fmt(det)}</strong><small>{det === undefined ? 'No inverse available' : Math.abs(det) < 1e-10 ? 'Collapses area' : det < 0 ? 'Reverses orientation' : 'Preserves orientation'}</small></div><div><span>Eigenvalues</span><strong class="eigenvalues">{current ? eigenvalues : '—'}</strong><small>Area scale: {det === undefined ? '—' : fmt(Math.abs(det))}</small></div></section>
      <p class="explanation">{gridMode === 'forward' ? 'Mv maps every grid point through M. The columns show where the two unit basis vectors land.' : 'Mx = k draws the lines aₙx + bₙy = k and cₙx + dₙy = k. Their intersections form the inverse-mapped grid from the reference.'} {canDragBasis ? 'Drag the red and blue handles to edit A, or drag P.' : 'Drag P or edit its coordinates. Basis handles can be dragged when n = 1, progress = 100%, and Mv is selected.'} <a href="https://www.desmos.com/calculator/fpknex6xam" target="_blank" rel="noreferrer">Inspired by your Desmos graph ↗</a></p>
    </div>
  </div>
  {/if}
</main>

<style>
  .playground { width: min(1440px, 100%); margin: auto; padding: 16px 32px 48px; }
  nav, header, .section-title, .animation-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  nav { font-size: .85rem; }
  header { padding: 32px 0; }
  .eyebrow { color: var(--accent); text-transform: uppercase; letter-spacing: .13em; font-size: .7rem; }
  h1 { margin-top: 10px; font-size: clamp(2rem, 4vw, 3.5rem); }
  h2 { font-size: .9rem; font-weight: 600; }
  button { border: 1px solid var(--line); border-radius: 7px; padding: 7px 12px; background: var(--raised); font-size: .75rem; min-height: 36px; }
  button:hover { border-color: var(--accent); }
  button:disabled { opacity: .4; }
  .header-actions { display:flex; align-items:center; gap:12px; flex-wrap:wrap; }
  .dimension-switch { display:flex; background:var(--surface); padding:3px; border-radius:999px; }
  .dimension-switch button { border:0; border-radius:999px; min-width:48px; background:transparent; }
  .dimension-switch .active { background:var(--accent); color:var(--bg); }
  .reset { flex-shrink: 0; }
  .workspace { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 24px; align-items: start; }
  .controls { background: var(--surface); border-radius: 14px; padding: 20px; }
  .controls section + section { margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--line); }
  .section-title > span { color: var(--muted); font-size: .7rem; }
  label { display: block; font-size: .75rem; color: var(--muted); }
  output { float: right; color: var(--text); font-variant-numeric: tabular-nums; }
  section > h2 { margin-bottom: 14px; }
  .matrix-editor { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 24px 0; font-size: 1.15rem; }
  .brackets { border-inline: 2px solid var(--muted); border-radius: 8px / 24px; padding: 4px 10px; }
  .entries { display: grid; grid-template-columns: repeat(2, 76px); gap: 6px; }
  input[type='number'] { width: 100%; min-width: 0; background: var(--raised); border: 1px solid var(--line); border-radius: 6px; padding: 8px; font: inherit; color: var(--text); font-size: .9rem; }
  .entries input { text-align: center; }
  .coefficient-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
  .presets { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
  .presets button { text-align: left; }
  .small { color: var(--muted); font-size: .7rem; line-height: 1.5; }
  .play { min-height: 30px; padding: 2px 8px; color: var(--accent); }
  .animation-heading { margin-top: 8px; }
  .point-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .point-inputs input { margin-top: 5px; }
  .point-result { font-size: .8rem; margin-top: 12px; color: var(--accent); }
  .visual-column { min-width: 0; }
  .graph-panel { position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
  .graph-toolbar { position: absolute; inset: 14px 14px auto; display: flex; align-items: center; justify-content: space-between; gap: 10px; z-index: 1; }
  .graph-toolbar > span { color: var(--muted); font-size: .7rem; background: var(--surface); padding: 4px 8px; border-radius: 6px; }
  .view-modes { display: flex; padding: 3px; background: var(--bg); border-radius: 999px; }
  .view-modes button { border: 0; border-radius: 999px; min-height: 30px; padding: 4px 12px; background: transparent; }
  .view-modes .active { background: var(--accent); color: var(--bg); }
  svg { width: 100%; display: block; touch-action: none; max-height: 75vh; user-select: none; -webkit-user-select: none; }
  svg text { pointer-events: none; }
  svg line { vector-effect: non-scaling-stroke; }
  .original-grid { stroke: var(--line); opacity: .28; stroke-width: .6; }
  .world-axis { stroke: var(--muted); opacity: .4; stroke-width: 1; }
  .transformed-grid { stroke: var(--accent); opacity: .35; stroke-width: .75; }
  .tick { fill: var(--muted); font-size: 10px; font-family: inherit; }
  .original-square { fill: none; stroke: var(--muted); stroke-dasharray: 5 5; opacity: .55; }
  .mapped-square { fill: var(--accent); fill-opacity: .15; stroke: var(--accent); stroke-width: 1.5; }
  .basis { stroke-width: 2.5; }
  .basis-x { stroke: #e87979; }
  .basis-y { stroke: #75a9ed; }
  .handle { fill: var(--surface); stroke-width: 2; }
  .draggable { cursor: grab; }
  .draggable:active { cursor: grabbing; }
  .basis-label { font-size: 13px; font-family: inherit; }
  .point-original { fill: var(--text); stroke: var(--surface); stroke-width: 2; }
  .point-transformed { fill: #c399f1; stroke: var(--surface); stroke-width: 2; }
  .point-label { fill: var(--text); font-size: 12px; font-family: inherit; }
  .point-trail { stroke: #c399f1; stroke-dasharray: 4 4; opacity: .7; }
  .graph-notice { position: absolute; inset: 70px 20px auto; padding: 12px; background: var(--raised); border: 1px solid var(--line); border-radius: 8px; font-size: .8rem; }
  .graph-footer { display: flex; flex-wrap: wrap; gap: 8px 20px; padding: 12px 16px; font-size: .65rem; color: var(--muted); border-top: 1px solid var(--line); }
  .graph-footer span { display: flex; align-items: center; gap: 6px; }
  i { width: 7px; height: 7px; border-radius: 50%; }
  .red { background: #e87979; } .blue { background: #75a9ed; } .mint { background: var(--accent); }
  .view-controls { padding: 18px 4px 0; }
  .checks { display: flex; flex-wrap: wrap; gap: 16px; }
  .checks label { display: flex; align-items: center; gap: 6px; }
  input[type='checkbox'] { accent-color: var(--accent); }
  .view-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 16px; }
  .readout { display: grid; grid-template-columns: 1fr 1fr 1.3fr; gap: 16px; padding: 20px; background: var(--surface); border-radius: 12px; margin-top: 12px; }
  .readout > div { min-width: 0; }
  .readout > div > span { display: block; color: var(--muted); font-size: .7rem; margin-bottom: 12px; }
  .readout strong { display: block; font-size: 1.4rem; font-weight: 500; overflow-wrap: anywhere; }
  .readout .eigenvalues { font-size: 1rem; }
  .readout small { display: block; margin-top: 6px; color: var(--muted); font-size: .65rem; }
  .mini-matrix { display: inline-grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; font-size: .8rem; text-align: center; }
  .explanation { color: var(--muted); font-size: .75rem; margin: 20px 4px 0; }
  .explanation a { text-decoration: underline; }
  @media (max-width: 950px) { .workspace { grid-template-columns: 260px minmax(0, 1fr); gap: 16px; } .controls { padding: 16px; } .readout { grid-template-columns: 1fr 1fr; } .readout > div:last-child { grid-column: 1 / -1; } .graph-toolbar > span { display: none; } }
  @media (max-width: 700px) { .playground { padding: 12px 16px 32px; } header { align-items: flex-start; flex-direction: column; padding: 24px 0; } .workspace { display: flex; flex-direction: column; } .visual-column { width: 100%; order: -1; } .controls { width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; } .controls section + section { margin-top: 0; } .controls section:first-child { grid-column: 1 / -1; } .entries { grid-template-columns: repeat(2, 90px); } svg { max-height: none; } }
  @media (max-width: 400px) { .controls { display: block; } .controls section + section { margin-top: 20px; } .readout { padding: 16px; } }
</style>
