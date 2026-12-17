<script lang="ts">
  import { resolve } from '$app/paths';
  import { colorModels } from '#lib/color-models.ts';
  import ColorSpace from '#lib/components/ColorSpace.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
</script>

<svelte:head><title>Color spaces in 3D · RGB, HSL, OKLCH, HWB & HSV</title><meta name="description" content="Explore RGB, HSL, OKLCH, HWB and HSV as interactive 3D color models. Rotate the models and mix your own color." /></svelte:head>
<main class="color-page">
  <nav><a href={resolve('/')}>← All applets</a><ThemeToggle /></nav>
  <header><span class="kicker">An interactive color lab</span><h1>Color has dimension.</h1><p>Five color spaces, five perspectives. Rotate the models and use the sliders to discover how coordinates become color.</p></header>
  <div class="models">{#each colorModels as model}<ColorSpace {model} />{/each}</div>
  <footer>The points sample each coordinate space. OKLCH shows only colours inside the sRGB gamut. The outlined point marks your selection. <a href="https://www.w3.org/TR/css-color-4/" target="_blank" rel="noreferrer">More about color models ↗</a></footer>
</main>

<style>
  .color-page { max-width: 1600px; margin: auto; padding: 16px 32px 48px; }
  nav { display: flex; align-items: center; justify-content: space-between; font-size: .85rem; }
  header { max-width: 720px; padding: 52px 0 40px; }
  .kicker { color: var(--accent); text-transform: uppercase; letter-spacing: .15em; font-size: .75rem; }
  h1 { margin-top: 14px; font-size: clamp(2.5rem, 5vw, 4.5rem); }
  header p { margin-top: 20px; color: var(--muted); max-width: 600px; }
  .models { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
  footer { color: var(--muted); font-size: .8rem; margin-top: 24px; max-width: 820px; }
  footer a { text-decoration: underline; }
  @media (max-width: 1000px) { .models { grid-template-columns: 1fr; max-width: 600px; margin: auto; } }
  @media (max-width: 600px) { .color-page { padding: 12px 16px 32px; } header { padding: 32px 0; } }
</style>
