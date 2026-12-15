<script lang="ts">
  let { groups, label, onselect, compact = false }: { compact?: boolean; groups: { label: string; keys: string[] }[]; label: (key: string) => string; onselect: (key: string) => void } = $props();
  let open = $state(false);
  let trigger: HTMLButtonElement;
  let menu: HTMLDivElement;
  function fitMenu() {
    const calculator = trigger.closest('.calculator');
    if (!calculator) return;
    const control = trigger.getBoundingClientRect();
    const bounds = calculator.getBoundingClientRect();
    const top = control.bottom + 6;
    const height = Math.max(0, Math.min(bounds.bottom - 24, window.innerHeight - 12) - top);
    menu.style.top = `${top}px`;
    const padding = parseFloat(getComputedStyle(calculator).paddingLeft);
    menu.style.left = `${compact ? bounds.left + padding : control.left}px`;
    menu.style.width = `${compact ? bounds.width - 2 * padding : control.width}px`;
    menu.style.maxHeight = `${height}px`;
  }
  $effect(() => {
    if (!open) return;
    fitMenu();
    const observer = new ResizeObserver(fitMenu);
    observer.observe(trigger);
    const calculator = trigger.closest('.calculator');
    if (calculator) observer.observe(calculator);
    window.addEventListener('resize', fitMenu);
    window.addEventListener('scroll', fitMenu, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fitMenu);
      window.removeEventListener('scroll', fitMenu, true);
    };
  });
  function navigate(event: KeyboardEvent) {
    const buttons = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % buttons.length;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); menu.hidePopover(); trigger.focus(); return; }
    else if (event.key === 'Tab') { menu.hidePopover(); return; }
    else return;
    event.preventDefault();
    event.stopPropagation();
    buttons[next]?.focus();
  }
</script>

<div class="function-dropdown" class:compact>
  <button class="trigger" aria-label="Functions" title="Functions" bind:this={trigger} popovertarget="function-menu" aria-haspopup="menu" aria-expanded={open}
    onkeydown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); menu.showPopover(); requestAnimationFrame(() => { const buttons = menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'); buttons[event.key === 'ArrowUp' ? buttons.length - 1 : 0]?.focus(); }); } }}>
    <span><span class="symbol">ƒ</span><span class="trigger-label">Functions</span></span><svg class:open width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
  </button>
  <div id="function-menu" class="menu" bind:this={menu} popover="auto" role="menu" aria-label="Scientific functions" tabindex="-1" onkeydown={navigate}
    ontoggle={event => { open = (event as ToggleEvent).newState === 'open'; if (open) { fitMenu(); requestAnimationFrame(() => menu.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true })); } }}>
    <div class="menu-header" role="presentation"><span>Scientific functions</span><span class="hint">esc to close</span></div>
    {#each groups as group, index}
      <div class="group" role="group" aria-labelledby={`function-group-${index}`}>
        <div class="group-title" id={`function-group-${index}`}>{group.label}</div>
        <div class="items" role="presentation">{#each group.keys as key}<button role="menuitem" tabindex="-1" aria-label={label(key)} onclick={() => { menu.hidePopover(); onselect(key); }}><span>{#if key === 'log base b'}log<sub>b</sub>{:else if key === 'n-th root'}<sup>n</sup>√x{:else if key === 'abs'}|x|{:else if key === 'cross'}a × b{:else}{key === 'sqrt' ? '√' : key}{/if}</span><small>{label(key).includes(' · ') ? label(key).split(' · ')[1] : ''}</small></button>{/each}</div>
      </div>
    {/each}
  </div>
</div>

<style>
  .function-dropdown { position: relative; }
  .trigger { width: 100%; min-height: 42px; display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--raised); color: var(--text); border: 0; border-radius: 8px; font: inherit; font-size: .85rem; }
  .compact .trigger { min-height: 44px; padding: 6px; font-size: .65rem; }
  .compact .trigger > span { gap: 0; }
  .compact .symbol { display: none; }
  .compact .trigger svg { width: 12px; }
  @media (max-width: 500px) { .compact .trigger-label { display: none; } .compact .symbol { display: inline; } }
  .trigger > span { display: flex; align-items: center; gap: 10px; }
  .symbol { color: var(--accent); font-size: 1.2rem; line-height: 1; }
  .trigger:hover, .trigger[aria-expanded='true'] { color: var(--accent); }
  svg.open { transform: rotate(180deg); }
  .menu { position: fixed; inset: auto; box-sizing: border-box; margin: 0; padding: 14px; overflow-y: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--raised); color: var(--text); box-shadow: 0 12px 36px #0003; overscroll-behavior: contain; }
  .menu-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: .75rem; padding: 0 2px 12px; border-bottom: 1px solid var(--line); }
  .hint { font-size: .65rem; color: var(--muted); }
  .group + .group { margin-top: 12px; }
  .group-title { font-size: .65rem; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; margin: 12px 2px 8px; }
  .items { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  .items button { min-height: 44px; padding: 7px; border: 1px solid transparent; border-radius: 7px; background: var(--surface); color: var(--text); font: inherit; text-align: left; }
  .items button > span { display: block; color: var(--accent); font-size: .95rem; }
  small { display: block; color: var(--muted); font-size: .6rem; }
  small:empty { display: none; }
  .items button:hover, .items button:focus-visible { border-color: var(--accent); background: var(--bg); }
</style>
