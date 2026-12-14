<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import type { MathfieldElement } from 'mathlive';
  let { latex, label = 'Exact result' }: { latex: string; label?: string } = $props();
  let host: HTMLDivElement;
  let field = $state<MathfieldElement>();
  $effect(() => { if (field) field.value = latex; });
  onMount(() => {
    let disposed = false;
    void import('mathlive').then(({ MathfieldElement }) => {
      if (disposed) return;
      MathfieldElement.fontsDirectory = `${resolve('/')}mathlive/fonts`;
      const element = new MathfieldElement();
      element.readOnly = true;
      element.tabIndex = -1;
      element.setAttribute('aria-label', label);
      element.value = latex;
      host.append(element);
      field = element;
    });
    return () => { disposed = true; field?.remove(); };
  });
</script>

<div class="exact-math" bind:this={host}></div>

<style>
  .exact-math { min-width: 0; overflow-x: auto; }
  .exact-math :global(math-field) { display: block; width: 100%; border: 0; background: transparent; color: var(--text); padding: 0; font-size: 1.5rem; text-align: left; pointer-events: none; }
  .exact-math :global(math-field::part(container)), .exact-math :global(math-field::part(content)) { padding: 0; }
  .exact-math :global(math-field::part(virtual-keyboard-toggle)), .exact-math :global(math-field::part(menu-toggle)) { display: none; }
</style>
