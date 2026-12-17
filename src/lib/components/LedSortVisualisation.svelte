<script lang="ts">
  import { resolve } from '$app/paths';
  import { onDestroy, onMount } from 'svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import RangeSlider from './RangeSlider.svelte';
  import { sortingSteps, type SortKind, type SortStep } from '#lib/led-sorting.ts';
  let { kind }: { kind: SortKind } = $props();
  const title = $derived(kind === 'bogosort' ? 'Bogosort' : 'Merge sort');
  let count = $state(5), speed = $state(150);
  let values = $state<number[]>([]), active = $state<number[]>([]);
  let running = $state(false), done = $state(false);
  let comparisons = $state(0), writes = $state(0), shuffles = $state(0);
  let message = $state('Randomise the LEDs to begin.');
  let iterator: Generator<SortStep> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function pause() { running = false; clearTimeout(timer); }
  function randomise() {
    pause(); values = Array.from({ length: count }, () => Math.floor(Math.random() * 360));
    active = []; comparisons = writes = shuffles = 0; done = false;
    iterator = sortingSteps(kind, values);
    message = 'Ready. Press Play or Step to sort the LEDs.';
  }
  function step() {
    if (done || !iterator) return;
    const next = iterator.next();
    if (next.done) { pause(); return; }
    const state = next.value;
    values = state.values; active = state.active; comparisons = state.comparisons;
    writes = state.writes; shuffles = state.shuffles; done = state.done; message = state.message;
    if (done) pause();
  }
  function tick() { if (!running) return; step(); if (running) timer = setTimeout(tick, speed); }
  function toggle() { if (running) pause(); else { if (done) randomise(); running = true; tick(); } }
  onMount(() => { count = kind === 'bogosort' ? 5 : 10; randomise(); });
  onDestroy(() => clearTimeout(timer));
</script>

<svelte:head><title>{title} · LED Sorting Algorithms</title><meta name="description" content={`Explore ${title.toLowerCase()} step by step with a strip of colourful RGB LEDs.`} /></svelte:head>
<div class="page-shell visualisation">
  <header class="topbar"><a href={resolve('/led-sorting-algorithms')}>← LED Sorting Algorithms</a><ThemeToggle /></header>
  <main><section class="intro"><h1>{title}</h1><p>{kind === 'bogosort' ? 'Shuffle the LEDs, check the order, and repeat until the colours form a spectrum. Fewer LEDs make a big difference: bogosort has no guaranteed finishing time.' : 'Merge sorted runs of LEDs into progressively larger runs until the entire strip forms a colour spectrum.'}</p></section>
    <section class="sorting-panel" aria-label={`Interactive ${title} visualisation`}>
      <div class="leds" style:grid-template-columns={`repeat(${count}, minmax(0, 1fr))`} role="img" aria-label={`LED hue values: ${values.join(', ')} degrees. ${done ? 'Sorted.' : ''}`}>
        {#each values as hue, i}<div class="led-column"><span class="led" class:active={active.includes(i) && !done} style:--led-color={`hsl(${hue} 100% 50%)`}></span><span class="value">{hue}°</span><span class="sorted-mark" aria-hidden="true">{done ? '✓' : ''}</span></div>{/each}
      </div>
      <p class="legend">{kind === 'bogosort' ? 'Outlined LEDs: shuffled strip' : 'Outlined LEDs: comparing buffered values or writing an output value'}</p>
      <div class="buttons"><button class="primary" onclick={toggle}>{running ? 'Ⅱ Pause' : done ? '↻ Run again' : '▶ Play'}</button><button onclick={step} disabled={running || done}>Step</button><button onclick={randomise}>Random colours</button></div>
      <div class="slider-row"><label for={`${kind}-speed`}>Speed</label><div><RangeSlider id={`${kind}-speed`} label="Sorting speed" min={10} max={500} step={10} value={510-speed} valueText={`${speed} milliseconds per step`} onvalue={value => speed=510-value} /></div><span>{speed} ms / step</span></div>
      <div class="slider-row"><label for={`${kind}-count`}>LEDs</label><div><RangeSlider id={`${kind}-count`} label="Number of LEDs" min={2} max={10} step={1} value={count} valueText={`${count} LEDs`} onvalue={value => { count=value; randomise(); }} /></div><span>{count}</span></div>
      <p class="stats">Comparisons: {comparisons}<span>{kind === 'bogosort' ? `Shuffles: ${shuffles}` : `Writes: ${writes}`}</span></p>
      <p class="status" role="status" aria-live={running ? 'off' : 'polite'}>{message}</p>
    </section>
    <section class="explanation"><h2>How it works</h2><p>{kind === 'bogosort' ? 'Each step checks whether the hue values are in ascending order. If they are not, it randomly shuffles the strip. It uses chance instead of a systematic sorting strategy.' : 'The algorithm starts with runs of one LED. It merges adjacent runs using a temporary buffer, doubling the run size on each pass. Compare steps read the buffer; write steps update the LED strip.'}</p></section>
  </main>
</div>

<style>
  .visualisation { max-width:680px; width:min(100% - 32px,680px); }
  .topbar { align-items:center; justify-content:space-between; } .topbar a { font-size:.85rem; min-height:44px; display:flex; align-items:center; }
  .intro { padding:32px 0; } .intro p { color:var(--muted); margin-top:20px; }
  .sorting-panel { padding:24px; border-radius:10px; background:var(--surface); }
  .leds { display:grid; gap:clamp(5px,1.5vw,14px); padding:28px 0 16px; }
  .led-column { display:flex; flex-direction:column; align-items:center; gap:12px; min-width:0; }
  .led { display:block; width:100%; max-width:64px; aspect-ratio:1; border-radius:50%; background:var(--led-color); border:1px solid color-mix(in srgb,var(--led-color),black 30%); box-shadow:0 0 12px color-mix(in srgb,var(--led-color) 35%,transparent); }
  .led.active { outline:2px solid var(--text); outline-offset:4px; }
  .value { font-size:clamp(.6rem,2.5vw,.8125rem); font-variant-numeric:tabular-nums; }
  .sorted-mark { min-height:18px; font-size:.8rem; color:var(--accent); }
  .legend,.stats,.status { font-size:.8rem; color:var(--muted); } .legend { margin-bottom:20px; }
  .buttons { display:flex; flex-wrap:wrap; gap:8px; }
  button { min-height:44px; padding:8px 16px; border:1px solid var(--line); border-radius:8px; background:var(--raised); font-size:.85rem; }
  button.primary { background:var(--accent); color:var(--bg); border-color:var(--accent); } button:disabled { opacity:.4; }
  .slider-row { display:flex; align-items:center; gap:12px; font-size:.75rem; color:var(--muted); margin-top:12px; }
  .slider-row > div { flex:1; min-width:60px; } .slider-row > span { min-width:85px; text-align:right; font-variant-numeric:tabular-nums; }
  .stats { display:flex; gap:24px; margin-top:16px; } .status { min-height:44px; margin-top:12px; }
  .explanation { margin-top:28px; } .explanation h2 { font-size:1rem; } .explanation p { margin-top:12px; font-size:.875rem; color:var(--muted); }
  @media(max-width:500px) { .sorting-panel { padding:16px; } .buttons { gap:6px; } button { padding:8px 12px; } }
</style>
