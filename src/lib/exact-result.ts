import { ComputeEngine } from '@cortex-js/compute-engine';

const engine = new ComputeEngine();

export function exactResult(latex: string, degrees: boolean, previous = '0'): string {
  engine.angularUnit = degrees ? 'deg' : 'rad';
  const source = latex.replace(/\\operatorname\{Ans\}/g, `\\left(${previous}\\right)`);
  const expression = engine.parse(source);
  if (!expression.isValid) throw new Error('Incomplete expression');
  return expression.evaluate({ numericApproximation: false }).latex;
}

export function evaluateResult(latex: string, degrees: boolean, previous = '0') {
  engine.angularUnit = degrees ? 'deg' : 'rad';
  const source = latex.replace(/\\operatorname\{Ans\}/g, `\\left(${previous}\\right)`);
  const expression = engine.parse(source);
  if (!expression.isValid) throw new Error('Complete the expression first.');
  const exact = expression.evaluate({ numericApproximation: false });
  const numeric = exact.N();
  const re = numeric.re;
  const im = numeric.im;
  if (!Number.isFinite(re) || !Number.isFinite(im)) throw new Error('No finite result. Check the expression and function domain.');
  const magnitude = engine.box(['Abs', exact]).evaluate({ numericApproximation: false });
  const phase = re === 0 && im === 0 ? engine.number(0) : engine.box(['Arg', exact]).evaluate({ numericApproximation: false });
  return { exact: exact.latex, re, im, polarExact: `${magnitude.latex}\\,\\angle\\,${phase.latex}${degrees ? '^\\circ' : '\\,\\mathrm{rad}'}` };
}
