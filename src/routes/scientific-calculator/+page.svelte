<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount, untrack } from 'svelte';
  import FunctionDropdown from '#lib/components/FunctionDropdown.svelte';
  import MathResult from '#lib/components/MathResult.svelte';
  import MathInput from '#lib/components/MathInput.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  import { formatResult, type NumberMode, type Notation } from '#lib/calculator-format.ts';
  let expression = $state('');
  let latex = $state('');
  let exactAnswer = $state('0');
  let numberMode = $state<NumberMode>('real');
  let notation = $state<Notation>('decimal');
  let settingsOpen = $state(false);
  let evaluate = $state<typeof import('#lib/exact-result.ts').evaluateResult>();
  onMount(() => { void import('#lib/exact-result.ts').then(module => evaluate = module.evaluateResult); });
  let degrees = $state(true);
  let answer = $state(0);
  const preview = $derived.by(() => {
    if (!expression.trim()) return { text: '0', exact: '0', answer: '0', value: undefined, error: '' };
    if (!evaluate) return { text: '…', exact: '\\ldots', answer: '0', value: undefined, error: 'Loading calculator…' };
    try {
      const evaluated = evaluate(latex, degrees, untrack(() => exactAnswer));
      if (numberMode === 'real' && evaluated.im !== 0) throw new Error('No real result. Choose Complex or Polar in settings.');
      return {
        text: formatResult(evaluated.re, evaluated.im, numberMode, notation, degrees),
        exact: numberMode === 'polar' ? evaluated.polarExact : evaluated.exact,
        answer: evaluated.exact, value: evaluated.re, error: ''
      };
    } catch (e) {
      return { text: '…', exact: '\\ldots', answer: '0', value: undefined, error: e instanceof Error ? e.message : 'Unable to calculate.' };
    }
  });
  const exact = $derived(preview.exact);
  const decimalLatex = $derived(preview.text.replace(/…/g, '\\ldots').replace(/×/g, '\\times ').replace(/10\^(-?\d+)/g, '10^{$1}').replace(/∠/g, '\\angle ').replace(/°/g, '^\\circ').replace(/ rad/g, '\\,\\mathrm{rad}').replace(/−/g, '-'));
  let error = $state('');
  let input: MathInput;
  const scientific = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'sqrt', 'x²', 'xʸ', 'n!', 'π', 'e', 'i', 'abs', '(', ')', 'Ans'];
  const functionGroups = [
    { label: 'Trigonometry', keys: ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh'] },
    { label: 'Logarithms & powers', keys: ['ln', 'log', 'log base b', 'sqrt', 'n-th root', 'x²', 'xʸ', 'n!', 'abs'] },
    { label: 'Complex numbers', keys: ['Re', 'Im', 'arg'] },
    { label: 'Series', keys: ['sum', 'prod'] },
    { label: 'Constants & expressions', keys: ['π', 'e', 'i', '(', ')', 'Ans'] }
  ];
  const functionLabel = (key: string) => ({ Re: 'Re · Real part', Im: 'Im · Imaginary part', arg: 'arg · Argument', sinh: 'sinh · Hyperbolic sine', cosh: 'cosh · Hyperbolic cosine', 'n-th root': 'ⁿ√ · n-th root', 'log base b': 'logᵦ · Logarithm to base b', sum: 'Σ · Finite sum', prod: 'Π · Finite product', sqrt: '√ · Square root', 'x²': 'x² · Square', 'xʸ': 'xʸ · Power', 'n!': 'n! · Factorial', abs: 'abs · Absolute value', asin: 'asin · Inverse sine', acos: 'acos · Inverse cosine', atan: 'atan · Inverse tangent', 'π': 'π · Pi', e: 'e · Euler’s number', Ans: 'Ans · Last result' }[key] ?? key);
  const keys = ['AC', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '='];
  function keyboard(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.key === 'Escape' && settingsOpen) { event.preventDefault(); settingsOpen = false; return; }
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('math-field, input, textarea, select, button, a, [contenteditable]')) return;
    if (event.key === 'Enter') { event.preventDefault(); solve(); }
    else if (event.key === 'Escape') { event.preventDefault(); press('AC'); }
    else if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); press('⌫'); }
    else if (/^[0-9a-zA-Z.=+\-*/^!%()π]$/.test(event.key)) { event.preventDefault(); insert(event.key); }
  }
  function insert(value: string) {
    input?.insert(value);
    error = '';
  }
  function solve() {
    try {
      if (preview.value === undefined) throw new Error(preview.error || 'Complete the expression first.');
      exactAnswer = preview.answer;
      answer = preview.value;
      error = '';
    } catch (e) { error = e instanceof Error ? e.message : 'Unable to calculate.'; }
  }
  function press(key: string) {
    if (key === '=') { solve(); return; }
    if (key === 'AC') { input.clear(); error = ''; return; }
    if (key === '⌫') { input.backspace(); error = ''; return; }
    if (key === '±') { input.setValue(expression ? `-(${expression})` : '-'); return; }
    if (['Re', 'Im', 'arg', 'sinh', 'cosh', 'n-th root', 'log base b', 'sum', 'prod'].includes(key)) { insert(key); return; }
    insert(key === 'x²' ? '^2' : key === 'xʸ' ? '^' : key === 'n!' ? '!' : scientific.includes(key) && /^[a-z]/.test(key) && !['e', 'i'].includes(key) ? `${key}(` : key);
  }
</script>

<svelte:window onkeydown={keyboard} />

<svelte:head><title>Scientific calculator · Jana Ruch</title><meta name="description" content="A scientific calculator with trigonometry, logarithms, powers, factorials, parentheses, and degree and radian modes." /></svelte:head>
<main class="calculator-page">
  <nav><a href={resolve('/')}>← All projects</a><ThemeToggle /></nav>
  <header><span class="eyebrow">A little space for big ideas</span><h1>Scientific calculator.</h1><p>From everyday arithmetic to your next equation.</p></header>
  <div class="layout">
    <section class="calculator" aria-label="Scientific calculator">
      <div class="toolbar"><div class="toolbar-actions"><div class="modes" aria-label="Angle unit"><button class:active={degrees} aria-pressed={degrees} onclick={() => degrees = true}>DEG</button><button class:active={!degrees} aria-pressed={!degrees} onclick={() => degrees = false}>RAD</button></div><button class="settings-toggle" aria-label="Calculator settings" aria-expanded={settingsOpen} aria-controls="calculator-settings" onclick={() => settingsOpen = !settingsOpen}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9.5 3-.6 2.1-1.8 1-2.1-.5-2.5 4.3L4 11.5v2l-1.5 1.6L5 19.4l2.1-.5 1.8 1 .6 2.1h5l.6-2.1 1.8-1 2.1.5 2.5-4.3-1.5-1.6v-2L21.5 10 19 5.6l-2.1.5-1.8-1L14.5 3z"/><circle cx="12" cy="12.5" r="3"/></svg></button></div></div>
      {#if settingsOpen}
        <div id="calculator-settings" class="settings-panel">
          <div class="settings-heading"><h2>Calculator settings</h2><button aria-label="Close settings" onclick={() => settingsOpen = false}>×</button></div>
          <fieldset><legend>Number mode</legend><div class="setting-options">{#each ['real', 'complex', 'polar'] as mode}<label><input type="radio" name="number-mode" value={mode} bind:group={numberMode} />{mode === 'real' ? 'Real' : mode === 'complex' ? 'Complex' : 'Polar'}</label>{/each}</div></fieldset>
          <fieldset><legend>Number format</legend><div class="setting-options">{#each ['decimal', 'eng', 'scientific'] as format}<label><input type="radio" name="notation" value={format} bind:group={notation} />{format === 'decimal' ? 'Decimal' : format === 'eng' ? 'Eng' : 'Scientific'}</label>{/each}</div></fieldset>
          <p>Complex: a + bi. Polar: magnitude ∠ angle, using DEG/RAD. Eng uses powers of 10 in multiples of three. Formatting applies to the approximate result.</p>
        </div>
      {/if}
      <div class="display"><MathInput bind:this={input} onvalue={(value, formula) => { expression = value; latex = formula; error = ''; }} onsubmit={solve} onclear={() => press('AC')} /><div class="result-row"><span class="result-label">Exact</span><MathResult latex={exact} /></div><div class="result-row"><span class="result-label">{notation === 'eng' ? 'Eng' : notation === 'scientific' ? 'Scientific' : 'Decimal'} ≈</span><output aria-live="polite" aria-label={preview.text}><MathResult latex={decimalLatex} label="Decimal result" /></output></div><p class="error" role="status">{error}</p></div>
      <div class="scientific">
        <FunctionDropdown groups={functionGroups} label={functionLabel} onselect={press} />
      </div>
      <div class="keypad">{#each keys as key}<button class:equals={key === '='} class:operator={['÷', '×', '−', '+'].includes(key)} class:clear={key === 'AC'} onclick={() => press(key)} aria-label={key === '⌫' ? 'Delete previous character' : key === 'AC' ? 'Clear all' : key === '±' ? 'Negate expression' : key}>{key}</button>{/each}</div>
    </section>

  </div>
</main>

<style>
  .calculator-page { max-width: 1080px; margin: auto; padding: 16px 28px 60px; }
  nav { display: flex; justify-content: space-between; align-items: center; font-size: .85rem; }
  header { padding: 28px 0 24px; }
  .eyebrow { text-transform: uppercase; font-size: .7rem; letter-spacing: .15em; color: var(--accent); }
  h1 { margin-top: 14px; font-size: clamp(2.2rem, 5vw, 3.6rem); }
  header p { margin-top: 16px; color: var(--muted); }
  .layout { display: grid; grid-template-columns: minmax(0, 500px); align-items: start; }
  .calculator { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 18px; }
  .toolbar { display: flex; justify-content: flex-end; align-items: center; font-size: .65rem; letter-spacing: .12em; color: var(--muted); }
  button { border: none; border-radius: 8px; background: var(--raised); min-height: 46px; }
  button:hover { filter: brightness(.93); }
  .toolbar-actions { display: flex; align-items: center; gap: 8px; }
  .settings-toggle { display: grid; place-items: center; width: 38px; min-height: 38px; color: var(--accent); }
  .settings-panel { margin-top: 16px; padding: 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--raised); }
  .settings-heading { display: flex; justify-content: space-between; align-items: center; }
  .settings-heading button { min-height: 32px; width: 32px; font-size: 1.4rem; }
  fieldset { border: 0; margin: 12px 0 0; padding: 0; min-width: 0; }
  legend { font-size: .75rem; color: var(--muted); margin-bottom: 8px; }
  .setting-options { display: flex; flex-wrap: wrap; gap: 8px; }
  .setting-options label { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; font-size: .8rem; cursor: pointer; }
  .setting-options label:has(input:checked) { border-color: var(--accent); color: var(--accent); }
  .setting-options input { accent-color: var(--accent); }
  .settings-panel p { margin-top: 12px; color: var(--muted); font-size: .75rem; }
  .modes { display: flex; background: var(--bg); padding: 3px; border-radius: 8px; gap: 3px; }
  .modes button { font-size: .7rem; min-height: 30px; padding: 4px 12px; background: transparent; }
  .modes .active { background: var(--accent); color: var(--bg); }
  .display { padding: 12px 0 10px; }
  .result-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; margin-top: 10px; }
  .result-label { color: var(--muted); font-size: .75rem; }
  output { display: block; min-width: 0; }
  .error { margin-top: 6px; font-size: .8rem; color: var(--text); }
  .error:empty { display: none; }
  .scientific { display: grid; gap: 4px; padding-bottom: 12px; border-bottom: 1px solid var(--line); margin-bottom: 12px; }
  .keypad { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .keypad button { min-height: 44px; font-size: 1.05rem; }
  .keypad .operator, .keypad .clear { color: var(--accent); }
  .keypad .equals { background: var(--accent); color: var(--bg); }
  h2 { font-size: .95rem; font-weight: 600; }
  @media (max-width: 760px) { .layout { grid-template-columns: 1fr; gap: 24px; } .calculator-page { max-width: 620px; padding: 12px 16px 40px; } .calculator { padding: 16px; } header { padding-top: 28px; } }
</style>
