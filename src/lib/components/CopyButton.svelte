<script lang="ts">
  import { onDestroy } from 'svelte';
  let { text, label }: { text: string; label: string } = $props();
  let status = $state<'idle' | 'copied' | 'error'>('idle');
  let timer: ReturnType<typeof setTimeout>;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      status = 'copied';
    } catch { status = 'error'; }
    clearTimeout(timer);
    timer = setTimeout(() => status = 'idle', 2000);
  }
  onDestroy(() => clearTimeout(timer));
</script>

<button onclick={copy} aria-label={label} title={status === 'error' ? 'Could not copy. Please try again.' : status === 'copied' ? 'Copied!' : `${label} as LaTeX`}>
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    {#if status === 'copied'}<path d="m5 12 4 4L19 6" />{:else if status === 'error'}<path d="m7 7 10 10M17 7 7 17" />{:else}<rect x="8" y="8" width="12" height="13" rx="2" /><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3" />{/if}
  </svg>
</button>
<span class="status" role="status">{status === 'copied' ? 'Copied to clipboard.' : status === 'error' ? 'Could not copy. Please try again.' : ''}</span>

<style>
  button { display: grid; place-items: center; flex-shrink: 0; width: 28px; height: 28px; border: 0; border-radius: 6px; background: transparent; color: var(--muted); padding: 0; }
  button:hover, button:focus-visible { color: var(--accent); background: var(--surface); }
  .status { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
