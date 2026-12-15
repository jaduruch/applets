<script lang="ts">
  import { onDestroy } from 'svelte';
  import RangeSlider from './RangeSlider.svelte';
  import { identity3, determinant3, transform3, inverse3, power3, rotation3, type Matrix3, type Vector3 } from '#lib/matrix3.ts';

  let matrix = $state<Matrix3>([1,.5,0, 0,1,.3, 0,0,1]);
  let exponent = $state(1), progress = $state(1);
  let point = $state<Vector3>([1,1,1]);
  let yaw = $state(-35), elevation = $state(25), extent = $state(5);
  let rotationAxis = $state(2), angle = $state(30);
  let mode = $state<'forward' | 'implicit'>('forward');
  let showOriginal = $state(true), showCube = $state(true), showAllPlanes = $state(false);
  let playing = $state(false);
  let drag: { x: number; y: number } | undefined;
  let frame = 0;
  const colors = ['#e87979', '#75a9ed', '#d5b46f'];
  const basis: Vector3[] = [[1,0,0], [0,1,0], [0,0,1]];
  const vertices: Vector3[] = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const faces = [[0,1,2,3], [4,5,6,7], [0,1,5,4], [2,3,7,6], [0,3,7,4], [1,2,6,5]];
  const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  const presets: { name: string; matrix: Matrix3 }[] = [
    { name: 'Identity', matrix: identity3 }, { name: 'Shear', matrix: [1,1,0, 0,1,.5, 0,0,1] },
    { name: 'Stretch', matrix: [2,0,0, 0,.5,0, 0,0,1.5] }, { name: 'Reflect', matrix: [-1,0,0, 0,1,0, 0,0,1] },
    { name: 'Project to XY', matrix: [1,0,0, 0,1,0, 0,0,0] }
  ];
  const powered = $derived(power3(matrix, exponent));
  const current = $derived(powered ? powered.map((v, i) => identity3[i] + (v - identity3[i]) * progress) as Matrix3 : null);
  const mapping = $derived(current ? mode === 'forward' ? current : inverse3(current) : null);
  const det = $derived(current ? determinant3(current) : undefined);
  const output = $derived(current ? transform3(current, point) : null);
  const grid = $derived.by(() => {
    const lines: { a: Vector3; b: Vector3 }[] = [];
    const planes = showAllPlanes ? [[0,1],[0,2],[1,2]] : [[0,1]];
    for (const [u,v] of planes) for (let i = -4; i <= 4; i++) {
      const a: Vector3 = [0,0,0], b: Vector3 = [0,0,0], c: Vector3 = [0,0,0], d: Vector3 = [0,0,0];
      a[u]=b[u]=i; a[v]=-4; b[v]=4; c[v]=d[v]=i; c[u]=-4; d[u]=4;
      lines.push({a,b},{a:c,b:d});
    }
    return lines;
  });
  const projectedFaces = $derived(mapping ? faces.map(face => {
    const points = face.map(index => project(transform3(mapping, vertices[index])));
    return { points: points.map(p => `${p.x},${p.y}`).join(' '), depth: points.reduce((sum,p) => sum+p.depth,0)/4 };
  }).sort((a,b) => a.depth-b.depth) : []);
  function fmt(value: number) { return Number(value.toPrecision(5)).toString(); }
  function project([x,y,z]: Vector3) {
    const az = yaw * Math.PI / 180, el = elevation * Math.PI / 180;
    const horizontal = x*Math.cos(az)-y*Math.sin(az);
    const depth = x*Math.sin(az)+y*Math.cos(az);
    return { x: 350+horizontal*270/extent, y: 365-(z*Math.cos(el)-depth*Math.sin(el))*270/extent, depth: depth*Math.cos(el)+z*Math.sin(el) };
  }
  function setEntry(index: number, value: number) { if (Number.isFinite(value)) { stop(); matrix[index]=Math.max(-5,Math.min(5,value)); } }
  function choose(value: Matrix3) { stop(); matrix=[...value]; exponent=1; progress=1; }
  function rotate() { choose(rotation3(rotationAxis,angle)); }
  function stop() { if(frame) cancelAnimationFrame(frame); frame=0; playing=false; }
  function animate() {
    if(playing) { stop(); return; }
    progress=0; playing=true;
    const start=performance.now();
    function step(now: number) { progress=Math.min(1,(now-start)/2200); if(progress<1) frame=requestAnimationFrame(step); else playing=false; }
    frame=requestAnimationFrame(step);
  }
  export function reset() { choose([1,.5,0,0,1,.3,0,0,1]); point=[1,1,1]; yaw=-35; elevation=25; extent=5; angle=30; rotationAxis=2; mode='forward'; showOriginal=true; showCube=true; showAllPlanes=false; }
  onDestroy(stop);
</script>

<div class="workspace3d">
  <aside class="controls" aria-label="3D matrix controls">
    <section><div class="section-heading"><h2>Transformation</h2><span>3 × 3</span></div>
      <div class="matrix-editor"><span>A =</span><div class="brackets entries">{#each matrix as value, index}<input aria-label={`3D matrix A row ${Math.floor(index/3)+1} column ${index%3+1}`} type="number" min="-5" max="5" step=".1" {value} oninput={event => setEntry(index,event.currentTarget.valueAsNumber)} />{/each}</div></div>
      <div class="presets">{#each presets as preset}<button onclick={() => choose(preset.matrix)}>{preset.name}</button>{/each}</div>
    </section>
    <section><h2>Rotation</h2><div class="segmented" role="group" aria-label="3D rotation axis">{#each ['X','Y','Z'] as axis, index}<button class:active={rotationAxis===index} aria-pressed={rotationAxis===index} onclick={() => { rotationAxis=index; rotate(); }}>{axis} axis</button>{/each}</div>
      <label for="3d-angle">Angle <output>{angle}°</output></label><RangeSlider id="3d-angle" label="3D matrix rotation angle" min={-180} max={180} step={1} value={angle} valueText={`${angle} degrees`} onvalue={value => { angle=value; rotate(); }} /><p class="small">Rotates A around the selected world axis. Camera and background stay fixed.</p>
    </section>
    <section><h2>Matrix power</h2><label for="3d-power">M = A<sup>n</sup> <output>n = {exponent}</output></label><RangeSlider id="3d-power" label="3D matrix exponent" min={-5} max={5} step={1} value={exponent} onvalue={value => { stop(); exponent=value; progress=1; }} />
      <div class="animation"><label for="3d-progress">Transformation progress</label><button disabled={!powered} onclick={animate}>{playing ? 'Ⅱ Pause' : '▷ Animate'}</button></div><RangeSlider id="3d-progress" label="3D transformation progress" min={0} max={1} step={.01} value={progress} valueText={`${Math.round(progress*100)} percent`} onvalue={value => { stop(); progress=value; }} />
    </section>
    <section><h2>Point P</h2><div class="point-inputs">{#each ['x','y','z'] as axis, index}<label>{axis}<input type="number" step=".1" value={point[index]} oninput={event => { const v=event.currentTarget.valueAsNumber; if(Number.isFinite(v)) point[index]=v; }} /></label>{/each}</div><p class="point-result">MP = {output ? `(${output.map(fmt).join(', ')})` : 'undefined'}</p></section>
  </aside>

  <div class="visual">
    <section class="graph-panel" aria-label="3D transformation graph">
      <div class="graph-toolbar"><div class="segmented" role="group" aria-label="3D grid mapping"><button class:active={mode==='forward'} aria-pressed={mode==='forward'} onclick={() => mode='forward'}>Mv</button><button class:active={mode==='implicit'} aria-pressed={mode==='implicit'} onclick={() => mode='implicit'}>Mx = k</button></div><span>Drag to orbit · 3D</span></div>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Camera sliders provide the keyboard equivalent of pointer orbiting.) -->
      <svg viewBox="0 0 700 700" role="img" aria-label="3D coordinate system with original and transformed grid, unit cube, basis vectors and point. Drag to orbit, or use the camera sliders."
        onpointerdown={event => { event.currentTarget.setPointerCapture(event.pointerId); drag={x:event.clientX,y:event.clientY}; }}
        onpointermove={event => { if(!drag) return; yaw+=(event.clientX-drag.x)*.4; elevation=Math.max(-80,Math.min(80,elevation+(event.clientY-drag.y)*.4)); drag={x:event.clientX,y:event.clientY}; }} onpointerup={() => drag=undefined} onpointercancel={() => drag=undefined}>
        <defs>{#each colors as color, index}<marker id={`3d-arrow-${index}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10Z" fill={color} /></marker>{/each}<clipPath id="matrix3-clip"><rect width="700" height="700" /></clipPath></defs>
        <g clip-path="url(#matrix3-clip)">
          {#if showOriginal}{#each grid as line}{@const a=project(line.a)}{@const b=project(line.b)}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class="original-grid" />{/each}{/if}
          {#each basis as axis, index}{@const a=project(axis.map(v=>v*-4) as Vector3)}{@const b=project(axis.map(v=>v*4) as Vector3)}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class="world-axis" /><text x={b.x+8} y={b.y-8} class="axis-label">{['x','y','z'][index]}</text>{/each}
          {#if mapping}
            {#each grid as line}{@const a=project(transform3(mapping,line.a))}{@const b=project(transform3(mapping,line.b))}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class="transformed-grid" />{/each}
            {#if showCube}
              {#each edges as [start,end]}{@const a=project(vertices[start])}{@const b=project(vertices[end])}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class="original-cube" />{/each}
              {#each projectedFaces as face}<polygon points={face.points} class="cube-face" />{/each}
              {#each edges as [start,end]}{@const a=project(transform3(mapping,vertices[start]))}{@const b=project(transform3(mapping,vertices[end]))}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class="cube-edge" />{/each}
            {/if}
            {#each basis as axis, index}{@const a=project([0,0,0])}{@const b=project(transform3(mapping,axis))}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors[index]} stroke-width="3" marker-end={`url(#3d-arrow-${index})`} /><circle cx={b.x} cy={b.y} r="4" fill={colors[index]} /><text x={b.x+12} y={b.y-12} fill={colors[index]} class="basis-label">{mode==='forward' ? 'M' : 'M⁻¹'}e{['₁','₂','₃'][index]}</text>{/each}
          {/if}
          {#each [project(point)] as p}<circle cx={p.x} cy={p.y} r="6" class="point-original" /><text x={p.x+10} y={p.y-10} class="axis-label">P</text>{#if output}{@const q=project(output)}<line x1={p.x} y1={p.y} x2={q.x} y2={q.y} class="point-trail" /><circle cx={q.x} cy={q.y} r="6" class="point-output" /><text x={q.x+10} y={q.y+20} class="axis-label">MP</text>{/if}{/each}
        </g>
      </svg>
      {#if !mapping}<p class="notice">{!powered ? 'A has no stable inverse. Choose a nonnegative exponent.' : 'M is singular. Switch to Mv to see the collapsed space.'}</p>{/if}
      <div class="legend">{#each colors as color,index}<span><i style:background={color}></i>{['First','Second','Third'][index]} basis vector</span>{/each}</div>
    </section>
    <section class="camera"><div class="checks"><label><input type="checkbox" bind:checked={showOriginal} /> Original grid</label><label><input type="checkbox" bind:checked={showCube} /> Unit cube</label><label><input type="checkbox" bind:checked={showAllPlanes} /> All grid planes</label><button onclick={() => { yaw=-35; elevation=25; extent=5; }}>Reset camera ↺</button></div>
      <div class="camera-sliders"><div><label for="3d-yaw">Orbit <output>{Math.round(yaw)}°</output></label><RangeSlider id="3d-yaw" label="Camera orbit" min={-180} max={180} step={1} value={((yaw+180)%360+360)%360-180} onvalue={value=>yaw=value} /></div><div><label for="3d-elevation">Elevation <output>{Math.round(elevation)}°</output></label><RangeSlider id="3d-elevation" label="Camera elevation" min={-80} max={80} step={1} value={elevation} onvalue={value=>elevation=value} /></div><div><label for="3d-extent">View extent <output>{extent}</output></label><RangeSlider id="3d-extent" label="3D view extent" min={1} max={20} step={.1} value={extent} onvalue={value=>extent=value} /></div></div>
    </section>
    <section class="readout"><div><span>Current M</span>{#if current}<div class="brackets mini-matrix">{#each current as value}<span>{fmt(value)}</span>{/each}</div>{:else}<strong>Undefined</strong>{/if}</div><div><span>det(M)</span><strong>{det===undefined ? '—' : fmt(det)}</strong><small>{det===undefined ? 'No inverse' : Math.abs(det)<1e-10 ? 'Collapses volume' : det<0 ? 'Reverses orientation' : 'Preserves orientation'}</small></div><div><span>Volume scale</span><strong>{det===undefined ? '—' : fmt(Math.abs(det))}</strong><small>Relative to the unit cube</small></div></section>
    <p class="explanation">The columns of M show where the three unit basis vectors land. Drag the scene to change the camera; use the matrix entries to change the transformation. In Mx = k mode, the grid and cube are mapped through M⁻¹. Point MP always shows the forward transformation.</p>
  </div>
</div>

<style>
  .workspace3d { display:grid; grid-template-columns:300px minmax(0,1fr); gap:24px; align-items:start; }
  .controls { background:var(--surface); border-radius:14px; padding:20px; }
  section + section { margin-top:22px; }
  .controls section + section { padding-top:20px; border-top:1px solid var(--line); }
  h2 { font-size:.9rem; font-weight:600; margin-bottom:14px; }
  .section-heading { display:flex; justify-content:space-between; align-items:baseline; }
  .section-heading > span { font-size:.7rem; color:var(--muted); }
  button { border:1px solid var(--line); border-radius:7px; padding:7px 10px; background:var(--raised); min-height:36px; font-size:.75rem; }
  button:hover { border-color:var(--accent); } button:disabled { opacity:.4; }
  .matrix-editor { display:flex; align-items:center; justify-content:center; gap:10px; margin:20px 0; }
  .brackets { border-inline:2px solid var(--muted); border-radius:8px / 24px; padding:4px 8px; }
  .entries { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; }
  input[type='number'] { width:100%; min-width:0; border:1px solid var(--line); border-radius:6px; padding:7px 3px; background:var(--raised); color:var(--text); font:inherit; font-size:.8rem; text-align:center; }
  .presets { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
  label { display:block; color:var(--muted); font-size:.75rem; } output { float:right; color:var(--text); font-variant-numeric:tabular-nums; }
  .segmented { display:flex; background:var(--bg); padding:3px; border-radius:999px; margin-bottom:12px; }
  .segmented button { flex:1; border:0; border-radius:999px; min-height:30px; padding:4px 10px; background:transparent; white-space:nowrap; }
  .segmented .active { background:var(--accent); color:var(--bg); }
  .small,.explanation { font-size:.7rem; color:var(--muted); }
  .animation { display:flex; align-items:center; justify-content:space-between; gap:8px; }
  .animation button { min-height:30px; padding:2px 8px; color:var(--accent); }
  .point-inputs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
  .point-inputs input { margin-top:5px; }
  .point-result { margin-top:12px; color:var(--accent); font-size:.8rem; }
  .visual { min-width:0; }
  .graph-panel { position:relative; border:1px solid var(--line); border-radius:14px; background:var(--surface); overflow:hidden; }
  .graph-toolbar { position:absolute; inset:14px 14px auto; display:flex; align-items:center; justify-content:space-between; gap:12px; z-index:1; }
  .graph-toolbar .segmented { margin:0; }
  .graph-toolbar > span { font-size:.7rem; color:var(--muted); background:var(--surface); padding:4px 8px; border-radius:6px; }
  svg { display:block; width:100%; max-height:75vh; touch-action:none; user-select:none; -webkit-user-select:none; cursor:grab; } svg:active { cursor:grabbing; }
  svg text { pointer-events:none; font-family:inherit; } svg line { vector-effect:non-scaling-stroke; }
  .original-grid { stroke:var(--line); opacity:.35; stroke-width:.65; } .world-axis { stroke:var(--muted); opacity:.5; stroke-width:1; }
  .axis-label { fill:var(--text); font-size:12px; } .basis-label { font-size:13px; }
  .transformed-grid { stroke:var(--accent); stroke-width:.85; opacity:.45; }
  .original-cube { stroke:var(--muted); opacity:.5; stroke-width:1; stroke-dasharray:4 4; }
  .cube-face { fill:var(--accent); fill-opacity:.08; } .cube-edge { stroke:var(--accent); stroke-width:1.5; }
  .point-original { fill:var(--text); stroke:var(--surface); stroke-width:2; } .point-output { fill:#c399f1; stroke:var(--surface); stroke-width:2; } .point-trail { stroke:#c399f1; stroke-dasharray:4 4; }
  .notice { position:absolute; inset:70px 20px auto; font-size:.8rem; border:1px solid var(--line); border-radius:8px; background:var(--raised); padding:12px; }
  .legend { display:flex; flex-wrap:wrap; gap:8px 20px; border-top:1px solid var(--line); padding:12px 16px; color:var(--muted); font-size:.65rem; }
  .legend span { display:flex; align-items:center; gap:6px; } .legend i { width:7px; height:7px; border-radius:50%; }
  .camera { margin-top:18px; } .checks { display:flex; align-items:center; flex-wrap:wrap; gap:14px; }
  .checks label { display:flex; align-items:center; gap:6px; } .checks button { margin-left:auto; font-size:.65rem; min-height:28px; }
  input[type='checkbox'] { accent-color:var(--accent); }
  .camera-sliders { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; margin-top:16px; }
  .readout { display:grid; grid-template-columns:1.2fr 1fr 1fr; gap:16px; background:var(--surface); padding:20px; border-radius:12px; margin-top:12px; }
  .readout > div { min-width:0; } .readout > div > span { display:block; color:var(--muted); font-size:.7rem; margin-bottom:12px; }
  .mini-matrix { display:inline-grid; grid-template-columns:repeat(3,1fr); gap:4px 12px; font-size:.75rem; text-align:center; }
  strong { display:block; font-size:1.4rem; font-weight:500; overflow-wrap:anywhere; } small { display:block; margin-top:6px; font-size:.65rem; color:var(--muted); }
  .explanation { margin:20px 4px 0; font-size:.75rem; }
  @media(max-width:950px) { .workspace3d { grid-template-columns:260px minmax(0,1fr); gap:16px; } .controls { padding:16px; } .readout { grid-template-columns:1fr 1fr; } .readout > div:first-child { grid-column:1/-1; } .graph-toolbar > span { display:none; } }
  @media(max-width:700px) { .workspace3d { display:flex; flex-direction:column; } .visual { width:100%; order:-1; } .controls { width:100%; display:grid; grid-template-columns:1fr 1fr; gap:20px; } .controls section:first-child { grid-column:1/-1; } .controls section+section { margin-top:0; } svg { max-height:none; } .entries { grid-template-columns:repeat(3,70px); } .camera-sliders { gap:12px; } }
  @media(max-width:400px) { .controls { display:block; } .controls section+section { margin-top:20px; } }
</style>
