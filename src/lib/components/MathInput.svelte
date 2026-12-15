<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import type { MathfieldElement } from 'mathlive';
  let { onvalue, onsubmit, onclear }: { onvalue: (value: string, latex: string) => void; onsubmit: () => void; onclear: () => void } = $props();
  let host: HTMLDivElement;
  let empty = $state(true);
  let field: MathfieldElement | undefined;
  let toLatex: ((value: string) => string) | undefined;
  function sync() {
    empty = !field?.value;
    const ascii = field?.getValue('ascii-math') ?? '';
    onvalue(ascii.replace(/\s+/g, '').replace(/arcsin/g, 'asin').replace(/arccos/g, 'acos').replace(/arctan/g, 'atan').replace(/\|([^|]+)\|/g, 'abs($1)'), field?.value ?? '');
  }
  export function focus() { field?.focus(); }
  export function insert(value: string) {
    if (!field) return;
    const templates: Record<string, string> = {
      reciprocal: '\\frac{1}{#?}',
      cross: '\\operatorname{cross}\\left(\\begin{pmatrix}#?\\\\#?\\\\#?\\end{pmatrix},\\begin{pmatrix}#?\\\\#?\\\\#?\\end{pmatrix}\\right)',
      'vector 2D': '\\begin{pmatrix}#?\\\\#?\\end{pmatrix}',
      'vector 3D': '\\begin{pmatrix}#?\\\\#?\\\\#?\\end{pmatrix}',
      'vector 4D': '\\begin{pmatrix}#?\\\\#?\\\\#?\\\\#?\\end{pmatrix}',
      'matrix 2×2': "\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}",
      'matrix 3×3': "\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}",
      'matrix 2×3': "\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}",
      'matrix 3×2': "\\begin{pmatrix}#?&#?\\\\#?&#?\\\\#?&#?\\end{pmatrix}",
      'matrix 4×4': "\\begin{pmatrix}#?&#?&#?&#?\\\\#?&#?&#?&#?\\\\#?&#?&#?&#?\\\\#?&#?&#?&#?\\end{pmatrix}",
      determinant: '\\det\\left(#?\\right)', inverse: '\\left(#?\\right)^{-1}', transpose: '\\left(#?\\right)^{\\mathsf{T}}',
      Re: '\\Re(#?)', Im: '\\Im(#?)', arg: '\\arg(#?)',
      sinh: '\\sinh(#?)', cosh: '\\cosh(#?)',
      'n-th root': '\\sqrt[#?]{#?}', 'log base b': '\\log_{#?}(#?)',
      sum: '\\sum_{n=#?}^{#?}\\left(#?\\right)', prod: '\\prod_{n=#?}^{#?}\\left(#?\\right)', '/': '\\frac{#@}{#?}', '÷': '\\frac{#@}{#?}', '×': '\\times', '−': '-', '^2': '^{2}', '^': '^{#?}', 'sqrt(': '\\sqrt{#?}', 'abs(': '\\left|#?\\right|', 'π': '\\pi', 'sin(': '\\sin(#?)', 'cos(': '\\cos(#?)', 'tan(': '\\tan(#?)', 'asin(': '\\arcsin(#?)', 'acos(': '\\arccos(#?)', 'atan(': '\\arctan(#?)', 'ln(': '\\ln(#?)', 'log(': '\\log(#?)', 'Ans': '\\operatorname{Ans}' };
    field.focus();
    field.insert(templates[value] ?? value, { format: 'latex', selectionMode: templates[value]?.includes('#?') ? 'placeholder' : 'after' });
    sync();
  }
  export function setValue(value: string) { if (field && toLatex) { field.value = toLatex(value); field.executeCommand('moveToMathfieldEnd'); sync(); field.focus(); } }
  export function clear() { if (field) { field.value = ''; sync(); field.focus(); } }
  export function backspace() { field?.executeCommand('deleteBackward'); sync(); focus(); }
  onMount(() => {
    let disposed = false;
    void import('mathlive').then(({ MathfieldElement, convertAsciiMathToLatex }) => {
      if (disposed) return;
      MathfieldElement.fontsDirectory = `${resolve('/')}mathlive/fonts`;
      MathfieldElement.soundsDirectory = null;
      toLatex = convertAsciiMathToLatex;
      field = new MathfieldElement();
      field.id = 'expression';
      field.setAttribute('aria-label', 'Expression');
      field.mathVirtualKeyboardPolicy = 'manual';
      field.smartSuperscript = false;
      field.addEventListener('input', sync);
      let caretComposition = false;
      field.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const caret = event.key === '^' || event.key === 'ˆ';
        const deadCaret = event.key === 'Dead' && !event.shiftKey && ['Equal', 'Backquote', 'BracketLeft'].includes(event.code);
        if (!caret && !deadCaret) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        caretComposition = true;
        field?.executeCommand(['switchMode', 'math']);
        field?.executeCommand('moveToSuperscript');
        sync();
      }, { capture: true });
      // Dead accent keys can still emit composition/input events after keydown.
      // Consume that second caret instead of letting it start LaTeX command mode.
      for (const type of ['compositionstart', 'compositionupdate', 'compositionend'] as const) {
        field.addEventListener(type, event => {
          if (!caretComposition) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          if (type === 'compositionend') {
            caretComposition = false;
            const remainder = event.data.replace(/^[\^ˆ\u0302]+/, '');
            if (remainder) field?.insert(remainder, { format: 'latex', mode: 'math', selectionMode: 'after' });
            sync();
          }
        }, { capture: true });
      }
      field.addEventListener('beforeinput', event => {
        const inputEvent = event as InputEvent;
        const data = inputEvent.data;
        if (!caretComposition || !data || !/^[\^ˆ\u0302]/.test(data)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!inputEvent.isComposing) {
          const remainder = data.replace(/^[\^ˆ\u0302]+/, '');
          if (remainder) {
            caretComposition = false;
            field?.insert(remainder, { format: 'latex', mode: 'math', selectionMode: 'after' });
            sync();
          }
        }
      }, { capture: true });
      field.addEventListener('blur', () => { caretComposition = false; });
      field.addEventListener('keypress', event => {
        if (!caretComposition || !['^', 'ˆ'].includes(event.key)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      }, { capture: true });
      field.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); onsubmit(); }
        else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onclear(); }
      });
      host.append(field);
    });
    return () => { disposed = true; field?.remove(); };
  });
</script>

<div class="math-input" bind:this={host}>
  {#if empty}<span class="placeholder" aria-hidden="true">Enter an expression</span>{/if}
</div>

<style>
  .math-input { position: relative; min-height: 64px; padding: 4px 0; cursor: text; }
  .math-input :global(math-field), .math-input :global(math-field::part(container)), .math-input :global(math-field::part(content)) { cursor: text; }
  .placeholder { position: absolute; z-index: 1; top: 32px; left: 22px; transform: translateY(-50%); color: var(--muted); font-size: 1.1rem; pointer-events: none; user-select: none; }
  .math-input :global(math-field) { display: block; width: 100%; min-height: 56px; padding: 6px 16px; border: 0; border-radius: 8px; background: var(--raised); color: var(--text); font-size: 1.25rem; --caret-color: var(--accent); --selection-background-color: var(--line); --contains-highlight-background-color: var(--surface); }
  .math-input :global(math-field:focus-within) { outline: none; box-shadow: none; }
  .math-input :global(math-field::part(virtual-keyboard-toggle)), .math-input :global(math-field::part(menu-toggle)) { display: none; }
</style>
