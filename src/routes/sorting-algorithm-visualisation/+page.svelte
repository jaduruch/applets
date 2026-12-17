<script lang="ts">
  import { resolve } from '$app/paths';
  import { onDestroy, onMount } from 'svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RangeSlider from '#lib/components/RangeSlider.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  const initialValues = Array<number>(10).fill(0);
  let values = $state([...initialValues]);
  let index = $state(0);
  let end = $state(initialValues.length - 1);
  let comparisons = $state(0);
  let swaps = $state(0);
  let running = $state(false);
  let illuminated = $state(false);
  let started = $state(false);
  let done = $state(false);
  let speed = $state(150);
  let status = $state('Light up the LEDs with random hue values to begin.');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pendingSwap = $state(false);
  let passSwapped = false;
  function pause() { running = false; clearTimeout(timer); }
  function step() {
    if (done || !illuminated) return;
    started = true;
    if (pendingSwap) {
      [values[index], values[index + 1]] = [values[index + 1], values[index]];
      swaps++; passSwapped = true; pendingSwap = false;
      status = 'Swapped the pair. Continue to the next comparison.';
      advance();
    } else {
      comparisons++;
      if (values[index] > values[index + 1]) {
        pendingSwap = true;
        status = `${values[index]} is greater than ${values[index + 1]}. This pair needs swapping.`;
      } else {
        status = `${values[index]} is less than or equal to ${values[index + 1]}. Keep this order.`;
        advance();
      }
    }
  }
  function advance() {
    index++;
    if (index >= end) {
      if (!passSwapped || end <= 1) {
        done = true; pause(); status = 'Sorted. The LEDs are arranged by hue.';
      } else {
        end--; index = 0; passSwapped = false;
      }
    }
  }
  function tick() {
    if (!running) return;
    step();
    if (running) timer = setTimeout(tick, speed);
  }
  function toggle() {
    if (running) pause();
    else if (!done) { running = true; tick(); }
  }
  function randomise() {
    pause();
    values = Array.from({ length: 10 }, () => Math.floor(Math.random() * 360));
    illuminated = true; started = false; index = 0; end = values.length - 1;
    comparisons = 0; swaps = 0; done = false; pendingSwap = false; passSwapped = false;
    status = 'LEDs lit. Press Play to sort their hue values.';
  }
  function primaryAction() {
    if (!illuminated || done) randomise();
    else toggle();
  }
  onMount(randomise);
  onDestroy(() => clearTimeout(timer));
</script>
<svelte:head><title>Bubble Sort</title></svelte:head>
<div class="page-shell visualisation">
  <header class="topbar"><a class="back-link" href={resolve('/led-sorting-algorithms')}>← LED Sorting Algorithms</a><ThemeToggle /></header>
  <main>
    <section class="intro">
      <h1>Bubble sort</h1>
      <p>Compare neighbouring LEDs and swap them when their hue values are out of order. Watch larger values move towards the end of the strip.</p>
    </section>
    <section class="sorting-panel" aria-label="Interactive bubble sort visualisation">
      <div class="leds" role="img" aria-label={!illuminated ? 'Ten LEDs, switched off.' : `LED hue values in degrees: ${values.join(', ')}. ${done ? 'Sorted.' : `Current pair: ${values[index]}, ${values[index + 1]}.`}`}>
        {#each values as value, i}
          <div class="led-column">
            <span class="led" class:lit={illuminated} class:active={started && illuminated && !done && (i === index || i === index + 1)} style:--led-color={`hsl(${value} 100% 50%)`}></span>
            <span class="value">{illuminated ? `${value}°` : '—'}</span>
            <span class="sorted-mark" aria-hidden="true">{illuminated && (done || i > end) ? '✓' : ''}</span>
          </div>
        {/each}
      </div>
      <div class="legend"><span>Outlined pair: comparing</span></div>
      <div class="controls">
        <button class="primary" onclick={primaryAction}>
          {#if !illuminated || done}Random colours{:else if running}<span aria-hidden="true">Ⅱ</span> Pause{:else}<span aria-hidden="true">▶</span> Play{/if}
        </button>
        <button onclick={step} disabled={!illuminated || running || done}>Step</button>
      </div>
      <div class="speed"><label for="sorting-speed">Speed</label><div class="speed-slider"><RangeSlider id="sorting-speed" label="Sorting speed" min={10} max={500} step={10} value={510 - speed} valueText={`${speed} milliseconds per step`} onvalue={(value) => speed = 510 - value} /></div><span>{speed} ms / step</span></div>
      <p class="stats">Comparisons: {comparisons} <span>Swaps: {swaps}</span></p>
      <p class="status" role="status" aria-live={running ? 'off' : 'polite'}>{status}</p>
    </section>
    <section class="explanation"><h2>How it works</h2><ol><li>Start at the beginning of the strip and compare two neighbouring hue values.</li><li>If the left value is larger, swap the two LEDs. Otherwise, keep their order.</li><li>Move to the next pair. At the end of each pass, the largest remaining value has reached its final position.</li><li>Repeat with the unsorted part. Stop when a pass makes no swaps or all positions are sorted.</li></ol></section>
    <a class="build-link" href="https://github.com/jaduruch/sorting_algorithm" target="_blank" rel="noopener noreferrer" aria-label="Build your own with Arduino & addressable LEDs (GitHub, opens in a new tab)"><Icon name="github" size={18} />Build your own with Arduino &amp; addressable LEDs</a>
  </main>
</div>
<style>
  .visualisation { max-width: 680px; width: min(100% - 32px, 680px); }
  .topbar { align-items: center; justify-content: space-between; }
  .back-link { display: inline-flex; align-items: center; min-height: 44px; font-size: .875rem; }
  .back-link:hover { color: var(--accent); }
  .intro { padding: 32px 0; }
  .intro p { margin-top: 20px; color: var(--muted); }
  .sorting-panel { padding: 24px; background: var(--surface); border-radius: 10px; }
  .leds { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: clamp(5px, 1.5vw, 14px); padding: 28px 0 16px; }
  .led-column { display: flex; min-width: 0; align-items: center; flex-direction: column; gap: 12px; }
  .led { display: block; width: 100%; aspect-ratio: 1; border-radius: 50%; background: var(--line); border: 1px solid var(--muted); }
  .led.lit { background: var(--led-color); border-color: color-mix(in srgb, var(--led-color), black 30%); box-shadow: 0 0 12px color-mix(in srgb, var(--led-color) 35%, transparent); }
  .led.active { outline: 2px solid var(--text); outline-offset: 4px; }
  .value { font-size: clamp(.6rem, 2.5vw, .8125rem); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .sorted-mark { height: 18px; color: var(--accent); font-size: .8125rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 8px 20px; font-size: .8125rem; color: var(--muted); margin-bottom: 24px; }
  .controls { display: flex; gap: 8px; flex-wrap: wrap; }
  button { min-height: 44px; padding: 8px 18px; border: 1px solid var(--line); border-radius: 8px; background: var(--raised); }
  button.primary { width: 180px; flex-shrink: 0; white-space: nowrap; background: var(--accent); color: var(--bg); border-color: var(--accent); font-weight: 600; }
  button:disabled { opacity: .45; }
  .speed { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 20px; font-size: .8125rem; }
  .speed-slider { flex: 1; min-width: 80px; }
  .speed span { color: var(--muted); }
  .stats { margin-top: 18px; font-size: .8125rem; font-variant-numeric: tabular-nums; }
  .stats span { margin-left: 20px; }
  .status { margin-top: 10px; min-height: 3.2em; color: var(--muted); font-size: .875rem; }
  .explanation { margin-top:28px; }
  .explanation h2 { font-size:1rem; }
  .explanation ol { padding-left:20px; margin:12px 0 0; color:var(--muted); font-size:.875rem; }
  .explanation li + li { margin-top:8px; }
  .build-link { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin-top: 20px; padding: 8px 0; font-size: .875rem; color: var(--accent); text-decoration: underline; }
  .build-link:hover { color: var(--text); }
  @media(max-width: 600px) {
    .led.active { outline-width: 1px; outline-offset: 1px; }
  }
  @media(max-width: 400px) { .sorting-panel { padding: 16px; } }
</style>
