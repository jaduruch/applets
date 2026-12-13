<script lang="ts">
  import { socials } from '#lib/config.ts';
  import Icon from './Icon.svelte';
</script>
{#if socials.some((social) => social.url)}
  <nav class="socials" aria-label="Social media">
    {#each socials.filter((social) => social.url) as social}
      <a href={social.url} target="_blank" rel="noopener noreferrer" aria-label={`${social.label} (opens in a new tab)`}><Icon name={social.icon} /><span>{social.label}</span></a>
    {/each}
  </nav>
{/if}
