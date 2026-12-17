<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount, untrack } from 'svelte';
  import RangeSlider from '#lib/components/RangeSlider.svelte';
  import CopyButton from '#lib/components/CopyButton.svelte';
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
  let significantDigits = $state(13);
  let settingsOpen = $state(false);
  let settingsDialog: HTMLDialogElement;
  let calculator: HTMLElement;
  function positionSettings() {
    const bounds = calculator.getBoundingClientRect();
    const width = Math.min(bounds.width - 24, window.innerWidth - 32);
    const top = Math.max(16, Math.min(bounds.top + 48, window.innerHeight - 380));
    settingsDialog.style.width = `${width}px`;
    settingsDialog.style.left = `${Math.max(16, Math.min(bounds.left + (bounds.width - width) / 2, window.innerWidth - width - 16))}px`;
    settingsDialog.style.top = `${top}px`;
    settingsDialog.style.maxHeight = `${window.innerHeight - top - 16}px`;
  }
  function openSettings() {
    positionSettings();
    settingsDialog.showModal();
    settingsOpen = true;
  }
  function closeSettings() { settingsDialog.close(); settingsOpen = false; }
  onMount(() => {
    const reposition = () => { if (settingsOpen) positionSettings(); };
    window.addEventListener('resize', reposition);
    return () => window.removeEventListener('resize', reposition);
  });
  let evaluate = $state<typeof import('#lib/exact-result.ts').evaluateResult>();
  onMount(() => { void import('#lib/exact-result.ts').then(module => evaluate = module.evaluateResult); });
  let degrees = $state(true);
  let answer = $state(0);
  const preview = $derived.by(() => {
    if (!expression.trim()) return { text: '0', exact: '0', answer: '0', value: undefined, error: '' };
    if (!evaluate) return { text: '…', exact: '\\ldots', answer: '0', value: undefined, error: 'Loading calculator…' };
    try {
      const evaluated = evaluate(latex, degrees, untrack(() => exactAnswer));
      if (evaluated.matrix) {
        if (numberMode === 'real' && evaluated.matrix.flat().some(entry => entry.im !== 0)) throw new Error('Complex matrix entries require Complex or Polar mode.');
        const exactRows = evaluated.matrix.map(row => row.map(entry => numberMode === 'polar' ? entry.polarExact : entry.exact));
        const decimalRows = evaluated.matrix.map(row => row.map(entry => formatResult(entry.re, entry.im, numberMode, notation, degrees, significantDigits)));
        return {
          text: decimalRows.map(row => `[${row.join(', ')}]`).join('; '),
          exact: `\\begin{pmatrix}${exactRows.map(row => row.join('&')).join('\\\\')}\\end{pmatrix}`,
          decimalFormula: `\\begin{pmatrix}${decimalRows.map(row => row.map(toMathLatex).join('&')).join('\\\\')}\\end{pmatrix}`,
          answer: evaluated.exact, value: 0, error: ''
        };
      }
      if (evaluated.vector) {
        if (numberMode === 'real' && evaluated.vector.some(entry => entry.im !== 0)) throw new Error('Complex vector components require Complex or Polar mode.');
        const exactEntries = evaluated.vector.map(entry => numberMode === 'polar' ? entry.polarExact : entry.exact);
        const decimalEntries = evaluated.vector.map(entry => formatResult(entry.re, entry.im, numberMode, notation, degrees, significantDigits));
        return {
          text: `[${decimalEntries.join('; ')}]`,
          exact: `\\begin{pmatrix}${exactEntries.join('\\\\')}\\end{pmatrix}`,
          decimalFormula: `\\begin{pmatrix}${decimalEntries.map(toMathLatex).join('\\\\')}\\end{pmatrix}`,
          answer: evaluated.exact, value: 0, error: ''
        };
      }
      if (evaluated.equation) {
        const solutions = evaluated.equation.solutions.filter(solution => numberMode !== 'real' || solution.im === 0);
        const all = evaluated.equation.all;
        const exactSolutions = solutions.map(solution => numberMode === 'polar' ? solution.polarExact : solution.exact);
        const exactValue = all ? `x\\in\\mathbb{${numberMode === 'real' ? 'R' : 'C'}}` : solutions.length === 1 ? `x=${exactSolutions[0]}` : solutions.length ? `x\\in\\left\\{${exactSolutions.join(',\\;')}\\right\\}` : '\\varnothing';
        const text = all ? 'All values of x' : solutions.length ? `x = ${solutions.map(solution => formatResult(solution.re, solution.im, numberMode, notation, degrees, significantDigits)).join('; ')}` : 'No solution';
        return { text, exact: exactValue, answer: untrack(() => exactAnswer), value: 0, error: '' };
      }
      if (numberMode === 'real'  && evaluated.im !== 0) throw new Error('No real result. Choose Complex or Polar in settings.');
      return {
        text: formatResult(evaluated.re, evaluated.im, numberMode, notation, degrees, significantDigits),
        exact: numberMode === 'polar' ? evaluated.polarExact : evaluated.exact,
        answer: evaluated.exact, value: evaluated.re, error: ''
      };
    } catch (e) {
      return { text: '…', exact: '\\ldots', answer: '0', value: undefined, error: e instanceof Error ? e.message : 'Unable to calculate.' };
    }
  });
  const exact = $derived(preview.exact);
  function toMathLatex(text: string) { return text.replace(/…/g, '\\ldots').replace(/×/g, '\\times ').replace(/10\^(-?\d+)/g, '10^{$1}').replace(/∠/g, '\\angle ').replace(/°/g, '^\\circ').replace(/ rad/g, '\\,\\mathrm{rad}').replace(/−/g, '-').replace(/e\^\(i · ([^)]+)\)/g, 'e^{i\\left($1\\right)}').replace(/ · /g, '\\,\\cdot\\,'); }
  const decimalLatex = $derived(preview.decimalFormula ?? (/^(All values of x|No solution)$/.test(preview.text) ? `\\text{${preview.text}}` : toMathLatex(preview.text)));
  let error = $state('');
  let input: MathInput;
  let history = $state<{ id: number; input: string; exact: string }[]>([]);
  let nextHistoryId = 0;
  let historyList: HTMLDivElement;
  let historyContent: HTMLDivElement;
  onMount(() => {
    const observer = new ResizeObserver(() => {
      historyList.scrollTop = historyList.scrollHeight;
    });
    observer.observe(historyContent);
    return () => observer.disconnect();
  });
  const scientific = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'sqrt', 'x²', 'xʸ', 'n!', 'π', 'e', 'i', 'abs', '(', ')', 'Ans'];
  const functionGroups = [
    { label: 'Trigonometry', keys: ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh'] },
    { label: 'Logarithms & powers', keys: ['ln', 'log', 'log base b', 'sqrt', 'n-th root', 'x²', 'xʸ', 'n!', 'abs'] },
    { label: 'Complex numbers', keys: ['Re', 'Im', 'arg'] },
    { label: 'Vectors', keys: ['vector 2D', 'vector 3D', 'vector 4D', 'cross'] },
    { label: 'Matrices', keys: ['matrix 2×2', 'matrix 3×3', 'matrix 2×3', 'matrix 3×2', 'matrix 4×4', 'determinant', 'inverse', 'transpose'] },
    { label: 'Series', keys: ['sum', 'prod'] },
    { label: 'Constants & expressions', keys: ['π', 'e', 'i', 'x', '=', '(', ')', 'Ans'] }
  ];
  const functionLabel = (key: string) => ({ cross: '× · Cross product', 'matrix 2×2': '2×2 · Matrix', 'matrix 3×3': '3×3 · Matrix', 'matrix 2×3': '2×3 · Matrix', 'matrix 3×2': '3×2 · Matrix', 'matrix 4×4': '4×4 · Matrix', determinant: 'det · Determinant', inverse: 'A⁻¹ · Inverse matrix', transpose: 'Aᵀ · Transpose', 'vector 2D': '2D · Two components', 'vector 3D': '3D · Three components', 'vector 4D': '4D · Four components', Re: 'Re · Real part', Im: 'Im · Imaginary part', arg: 'arg · Argument', sinh: 'sinh · Hyperbolic sine', cosh: 'cosh · Hyperbolic cosine', 'n-th root': 'ⁿ√ · n-th root', 'log base b': 'logᵦ · Logarithm to base b', sum: 'Σ · Finite sum', prod: 'Π · Finite product', sqrt: '√ · Square root', 'x²': 'x² · Square', 'xʸ': 'xʸ · Power', 'n!': 'n! · Factorial', abs: 'abs · Absolute value', asin: 'asin · Inverse sine', acos: 'acos · Inverse cosine', atan: 'atan · Inverse tangent', 'π': 'π · Pi', e: 'e · Euler’s number', Ans: 'Ans · Last result' }[key] ?? key);
  const keys = ['AC', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '='];
  const keypadRows = Array.from({ length: 5 }, (_, row) => keys.slice(row * 4, row * 4 + 4));
  const quickFunctions = ['reciprocal', 'n-th root', 'xʸ', 'log base b'];
  function keyboard(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.key === 'Escape' && settingsOpen) { event.preventDefault(); closeSettings(); return; }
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
      history = [...history, { id: nextHistoryId++, input: latex, exact: preview.exact }].slice(-100);
      requestAnimationFrame(() => historyList?.scrollTo({ top: historyList.scrollHeight }));
      exactAnswer = preview.answer;
      answer = preview.value;
      error = '';
      input.clear();
    } catch (e) { error = e instanceof Error ? e.message : 'Unable to calculate.'; }
  }
  function press(key: string) {
    if (key === '=') { solve(); return; }
    if (key === 'AC') { input.clear(); error = ''; return; }
    if (key === '⌫') { input.backspace(); error = ''; return; }
    if (key === '±') { input.setValue(expression ? `-(${expression})` : '-'); return; }
    if (key.startsWith('matrix ') || ['determinant', 'inverse', 'transpose', 'cross', 'reciprocal'].includes(key)) { insert(key); return; }
    if (['Re', 'Im', 'arg', 'sinh', 'cosh', 'n-th root', 'log base b', 'sum', 'prod', 'vector 2D', 'vector 3D', 'vector 4D'].includes(key)) { insert(key); return; }
    insert(key === 'x²' ? '^2' : key === 'xʸ' ? '^' : key === 'n!' ? '!' : scientific.includes(key) && /^[a-z]/.test(key) && !['e', 'i'].includes(key) ? `${key}(` : key);
  }
</script>

<svelte:window onkeydown={keyboard} />

<svelte:head><title>Scientific calculator · Interactive applets</title><meta name="description" content="A scientific calculator with trigonometry, logarithms, powers, factorials, parentheses, and degree and radian modes." /></svelte:head>
<main class="calculator-page">
  <nav><a href={resolve('/')}>← All applets</a><ThemeToggle /></nav>
  <header><h1>Scientific calculator.</h1></header>
  <div class="layout">
    <section class="calculator" bind:this={calculator} aria-label="Scientific calculator">
      <div class="calculation-field">
      <div class="toolbar"><div class="toolbar-actions"><div class="modes" class:rad={!degrees} role="group" aria-label="Angle unit"><button class:active={degrees} aria-pressed={degrees} onclick={() => degrees = true}>DEG</button><button class:active={!degrees} aria-pressed={!degrees} onclick={() => degrees = false}>RAD</button></div><button class="settings-toggle" aria-label="Calculator settings" aria-expanded={settingsOpen} aria-controls="calculator-settings" aria-haspopup="dialog" onclick={openSettings}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9.5 3-.6 2.1-1.8 1-2.1-.5-2.5 4.3L4 11.5v2l-1.5 1.6L5 19.4l2.1-.5 1.8 1 .6 2.1h5l.6-2.1 1.8-1 2.1.5 2.5-4.3-1.5-1.6v-2L21.5 10 19 5.6l-2.1.5-1.8-1L14.5 3z"/><circle cx="12" cy="12.5" r="3"/></svg></button></div></div>
        <dialog id="calculator-settings" class="settings-panel" bind:this={settingsDialog} aria-labelledby="settings-title" onclose={() => settingsOpen = false}>
          <div class="settings-heading"><h2 id="settings-title">Calculator settings</h2><button aria-label="Close settings" onclick={closeSettings}>×</button></div>
          <fieldset><legend>Number mode</legend><div class="setting-options">{#each ['real', 'complex', 'polar'] as mode}<label><input type="radio" name="number-mode" value={mode} bind:group={numberMode} />{mode === 'real' ? 'Real' : mode === 'complex' ? 'Complex' : 'Polar'}</label>{/each}</div></fieldset>
          <fieldset><legend>Number format</legend><div class="setting-options">{#each ['decimal', 'eng', 'scientific'] as format}<label><input type="radio" name="notation" value={format} bind:group={notation} />{format === 'decimal' ? 'Decimal' : format === 'eng' ? 'Eng' : 'Scientific'}</label>{/each}</div></fieldset>
          <div class="precision-setting"><label for="significant-digits">Significant digits <span>{significantDigits}</span></label><RangeSlider id="significant-digits" label="Significant digits" min={2} max={15} step={1} value={significantDigits} valueText={`${significantDigits} significant digits`} onvalue={value => significantDigits = value} /><div class="precision-limits" aria-hidden="true"><span>2</span><span>15</span></div></div>
          <p>Complex: a + bi. Polar: r ∠ φ in DEG, r · e^(iφ) in RAD. Eng uses powers of 10 in multiples of three. Formatting applies to the approximate result.</p>
        </dialog>
      <section class="history" aria-label="Calculation history">
        <div class="history-heading">{#if history.length}<button onclick={() => history = []} aria-label="Clear calculation history">Clear history</button>{/if}</div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (The scrollable history must be focusable for keyboard scrolling.) -->
        <div class="history-list" bind:this={historyList} role="region" aria-label="Previous inputs and exact results" tabindex="0">
          <div class="history-content" bind:this={historyContent}>
          {#if history.length}
            {#each history as item (item.id)}
              <div class="history-row"><div class="history-cell history-input"><MathResult latex={item.input} label="Previous input" compact /></div><div class="history-cell"><MathResult latex={item.exact} label="Previous exact result" compact align="right" /><CopyButton text={item.input} label="Copy input" /></div></div>
            {/each}
          {:else}<p class="history-empty">—</p>{/if}
          </div>
        </div>
      </section>
      <div class="current-input"><MathInput bind:this={input} onvalue={(value, formula) => { expression = value; latex = formula; error = ''; }} onsubmit={solve} onclear={() => press('AC')} /></div>
      </div>
      <div class="display"><div class="result-row"><span class="result-label">Exact</span><MathResult latex={exact} /></div><div class="result-row"><span class="result-label">{notation === 'eng' ? 'Eng' : notation === 'scientific' ? 'Scientific' : 'Decimal'} ≈</span><output aria-live="polite" aria-label={preview.text}><MathResult latex={decimalLatex} label="Decimal result" /></output></div><p class="error" role="status">{error || (latex.includes('x') ? preview.error : '')}</p></div>
      <div class="keypad">
        {#each keypadRows as row, rowIndex}
          {#if rowIndex === 0}
            <FunctionDropdown compact groups={functionGroups} label={functionLabel} onselect={key => key === '=' ? insert('=') : press(key)} />
          {:else}
            {@const quick = quickFunctions[rowIndex - 1]}
            <button class="quick-function" aria-label={quick === 'reciprocal' ? 'Reciprocal' : functionLabel(quick)} onclick={() => press(quick)}>{#if quick === 'reciprocal'}1/n{:else if quick === 'n-th root'}<sup>n</sup>√x{:else if quick === 'xʸ'}y<sup>x</sup>{:else}log<sub>b</sub>{/if}</button>
          {/if}
          {#each row as key}<button class:equals={key === '='} class:operator={['÷', '×', '−', '+'].includes(key)} class:clear={key === 'AC'} onclick={() => press(key)} aria-label={key === '⌫' ? 'Delete previous character' : key === 'AC' ? 'Clear all' : key === '±' ? 'Negate expression' : key}>{key}</button>{/each}
        {/each}
      </div>
    </section>

  </div>
</main>

<style>
  .calculator-page { max-width: 1080px; margin: auto; padding: 16px 28px 60px; }
  nav { display: flex; justify-content: space-between; align-items: center; font-size: .85rem; }
  header { padding: 28px 0 24px; }
  h1 { margin-top: 14px; font-size: clamp(2.2rem, 5vw, 3.6rem); }
  .layout { display: grid; grid-template-columns: minmax(0, 500px); align-items: start; }
  .calculator { --calculator-padding: 18px; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: var(--calculator-padding); }
  .toolbar { padding: 10px 12px 0; display: flex; justify-content: flex-end; align-items: center; font-size: .65rem; letter-spacing: .12em; color: var(--muted); }
  button { border: none; border-radius: 8px; background: var(--raised); min-height: 46px; }
  button:hover { filter: brightness(.93); }
  .toolbar-actions { display: flex; width: 100%; justify-content: space-between; align-items: center; gap: 8px; }
  .settings-toggle { display: grid; place-items: center; width: 38px; min-height: 38px; color: var(--accent); }
  .settings-panel { position: fixed; inset: auto; box-sizing: border-box; margin: 0; padding: 16px; overflow-y: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--raised); color: var(--text); box-shadow: 0 16px 48px #0005; }
  .settings-panel::backdrop { background: #0004; }
  .settings-heading { display: flex; justify-content: space-between; align-items: center; }
  .settings-heading button { min-height: 32px; width: 32px; font-size: 1.4rem; }
  fieldset { border: 0; margin: 12px 0 0; padding: 0; min-width: 0; }
  legend { font-size: .75rem; color: var(--muted); margin-bottom: 8px; }
  .setting-options { display: flex; flex-wrap: wrap; gap: 8px; }
  .setting-options label { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; font-size: .8rem; cursor: pointer; }
  .setting-options label:has(input:checked) { border-color: var(--accent); color: var(--accent); }
  .setting-options input { accent-color: var(--accent); }
  .precision-setting { margin-top: 16px; }
  .precision-setting label { display: flex; justify-content: space-between; font-size: .75rem; color: var(--muted); }
  .precision-setting label span { color: var(--text); font-variant-numeric: tabular-nums; }
  .precision-limits { display: flex; justify-content: space-between; color: var(--muted); font-size: .65rem; margin-top: -6px; }
  .settings-panel p { margin-top: 12px; color: var(--muted); font-size: .75rem; }
  .modes { position: relative; display: grid; grid-template-columns: repeat(2, 42px); background: var(--bg); padding: 3px; border-radius: 999px; isolation: isolate; }
  .modes::before { content: ''; position: absolute; inset: 3px auto 3px 3px; width: 42px; border-radius: 999px; background: var(--accent); transform: translateX(0); transition: transform .24s cubic-bezier(.22, 1, .36, 1); z-index: -1; }
  .modes.rad::before { transform: translateX(100%); }
  .modes button { font-size: .6rem; min-height: 24px; padding: 2px 6px; border-radius: 999px; background: transparent; transition: color .18s ease; }
  .modes button:hover { filter: none; }
  .modes .active { color: var(--bg); }
  @media (prefers-reduced-motion: reduce) { .modes::before, .modes button { transition: none; } }
  .calculation-field { margin: calc(-1 * var(--calculator-padding)) calc(-1 * var(--calculator-padding)) 0; border-radius: 15px 15px 0 0; background: var(--raised); overflow: hidden; }
  .history { padding: 12px 16px 0; }
  .current-input { margin: 0 16px; border-top: 1px solid var(--line); padding: 4px 0; }
  .current-input :global(math-field) { padding-inline: 0; border-radius: 0; background: transparent; }
  .current-input :global(.placeholder) { left: 6px; }
  .history-heading { display: flex; justify-content: flex-end; align-items: center; min-height: 24px; }
  .history-heading button { min-height: 24px; padding: 0 4px; background: transparent; color: var(--muted); font-size: .7rem; }
  .history-list { height: 160px; overflow-y: auto; overflow-anchor: none; scroll-padding-bottom: 12px; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
  .history-content { padding-bottom: 12px; }
  .history-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 12px; padding: 8px 0; }
  .history-cell { display: grid; grid-template-columns: minmax(0, 1fr) 28px; align-items: center; gap: 4px; min-width: 0; }
  .history-input { grid-template-columns: minmax(0, 1fr); }
  .history-row + .history-row { border-top: 1px solid var(--line); }
  .history-empty { padding: 4px 0; color: var(--muted); font-size: .8rem; }
  .display { padding: 12px 0 10px; }
  .result-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; margin-top: 10px; }
  .result-label { color: var(--muted); font-size: .75rem; }
  output { display: block; min-width: 0; }
  .error { margin-top: 6px; font-size: .8rem; color: var(--text); }
  .error:empty { display: none; }
  .keypad { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .keypad button { min-height: 44px; font-size: 1.05rem; }
  .keypad .quick-function { color: var(--accent); font-size: .9rem; }
  .keypad .operator, .keypad .clear { color: var(--accent); }
  .keypad .equals { background: var(--accent); color: var(--bg); }
  h2 { font-size: .95rem; font-weight: 600; }
  @media (max-width: 760px) { .layout { grid-template-columns: 1fr; gap: 24px; } .calculator-page { max-width: 620px; padding: 12px 16px 40px; } .calculator { --calculator-padding: 16px; } header { padding-top: 28px; } }
</style>
