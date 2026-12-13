<script lang="ts">
  import type { IconName } from '#lib/config.ts';
  let { name, size = 20 }: { name: IconName; size?: number } = $props();
  const paths: Record<IconName, string> = {
    atom: 'M12 11.99h.01 M21 12c0 2.2-4 4-9 4s-9-1.8-9-4 4-4 9-4 9 1.8 9 4Z M16.5 4.2c1.9 1.1 1.5 5.5-1 9.8s-6.1 6.9-8 5.8-1.5-5.5 1-9.8 6.1-6.9 8-5.8Z M7.5 4.2c1.9-1.1 5.5 1.5 8 5.8s2.9 8.7 1 9.8-5.5-1.5-8-5.8-2.9-8.7-1-9.8Z',
    led: 'M4 17h3v4H4z M10.5 10h3v11h-3z M17 3h3v18h-3z',
    circuit: 'M2 12h4l2-5 4 10 4-10 2 5h4',
    globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18 M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
    github: 'M9 19c-4 1-4-2-6-2m12 5v-4c0-1 .1-1.5-.5-2 3-.3 6-1.5 6-6a5 5 0 0 0-1.5-3.5c.2-1 .2-2-.2-3-2 0-3.5 1-4 1.3a14 14 0 0 0-6 0C8.3 4.5 6.8 3.5 5 3.5c-.5 1-.5 2-.3 3A5 5 0 0 0 3 10c0 4.5 3 5.7 6 6-.5.5-.5 1.2-.5 2v4',
    instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M17.5 6.5h.01',
    tiktok: 'M14 3v12a4 4 0 1 1-4-4 M14 3c1 4 3 5 6 5',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    moon: 'M20.5 13a9 9 0 0 1-9.5-9.5A9 9 0 1 0 20.5 13Z',
    monitor: 'M3 4h18v13H3z M8 21h8m-4-4v4',
    pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'
  };
</script>
<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
