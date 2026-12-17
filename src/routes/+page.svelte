<script lang="ts">
  import { projects } from '#lib/config.ts';
  import Profile from '#lib/components/Profile.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  import FeaturedProject from '#lib/components/FeaturedProject.svelte';
  import ProjectCard from '#lib/components/ProjectCard.svelte';
  const visibleProjects = projects.filter((project) => project.visible !== false).sort((a, b) => a.order - b.order);
  const groups = [
    { id: 'current', title: 'New applets', projects: visibleProjects.filter((project) => project.category === 'current') },
    { id: 'other', title: 'Explore applets', projects: visibleProjects.filter((project) => project.category !== 'current') }
  ];
</script>
<svelte:head><title>Interactive applets · Mathematics, science & computing</title></svelte:head>
<a class="skip-link" href="#applets">Skip to applets</a>
<div class="page-shell" id="top">
  <header class="topbar"><ThemeToggle /></header>
  <main>
    <Profile />
    <div id="applets">
      {#each groups as group}
        {#if group.projects.length}
          <section class="project-section" aria-labelledby={`${group.id}-heading`}>
            <div class="section-heading"><h2 id={`${group.id}-heading`}>{group.title}</h2></div>
            <div class="projects">
              {#each group.projects as project (project.id)}
                {#if project.featured}<FeaturedProject {project} />{:else}<ProjectCard {project} />{/if}
              {/each}
            </div>
          </section>
        {/if}
      {/each}
    </div>
  </main>
</div>
