<script lang="ts">
  import { resolve } from '$app/paths';
  import { sortingProjects } from '#lib/config.ts';
  import LedTheory from '#lib/components/LedTheory.svelte';
  import ProjectCard from '#lib/components/ProjectCard.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
</script>

<svelte:head><title>LED Sorting Algorithms · Interactive applets</title><meta name="description" content="Explore Bubble Sort, Bogosort and Merge Sort with interactive RGB LED visualisations." /></svelte:head>
<div class="page-shell">
  <header class="topbar"><a href={resolve('/')}>← All applets</a><ThemeToggle /></header>
  <main><section class="intro"><h1>LED Sorting Algorithms</h1><p>Explore how three sorting algorithms order the same kind of data: LED hue values. Choose an applet to follow the comparisons, swaps and writes step by step.</p></section><div class="colour-theory"><LedTheory /></div><div class="projects">{#each sortingProjects as project}<ProjectCard {project} />{/each}</div></main>
</div>

<style>
  .topbar { justify-content:space-between; align-items:center; } .topbar a { display:flex; align-items:center; min-height:44px; font-size:.85rem; }
  .colour-theory { margin-bottom:32px; }
  .intro { padding:32px 0; } h1 { font-size:clamp(2rem,7vw,3rem); } p { margin-top:20px; color:var(--muted); }
</style>
