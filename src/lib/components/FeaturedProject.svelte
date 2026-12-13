<script lang="ts">
  import { projectLinks, type Project } from '#lib/config.ts';
  import Icon from './Icon.svelte';
  let { project }: { project: Project } = $props();
  const links = $derived(projectLinks(project));
  const primary = $derived(links[0]);
</script>
<article class="featured">
  {#if project.image}<img class="featured-image" src={project.image.src} alt={project.image.alt} />{/if}
  <h3>{#if primary}<a class="card-link" href={primary.url} target={primary.url.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer" aria-label={`${project.title}${primary.url.startsWith('/') ? '' : ' (opens in a new tab)'}`}>{project.title}</a>{:else}{project.title}{/if}</h3>
  <p class="project-description">{project.description}</p>
  {#if primary}<div class="project-links"><span class="card-destination"><Icon name={primary.icon} size={16} />{primary.url.startsWith('/') ? primary.label : new URL(primary.url).hostname.replace(/^www\./, '')}</span>{#each links.slice(1) as link}<a class="secondary-link" href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${project.title}: ${link.label} (opens in a new tab)`}><Icon name={link.icon} size={16} />{link.label}</a>{/each}</div>{/if}
</article>
