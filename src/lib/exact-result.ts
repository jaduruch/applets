import { ComputeEngine, isFunction, isExpression, type Expression } from '@cortex-js/compute-engine';

const engine = new ComputeEngine();

// Abs is broadcast over lists by the engine. For vectors, bars mean length.
function vectorMagnitudes(expression: Expression): Expression {
  if (!isFunction(expression)) return expression;
  const operands = expression.ops.map(vectorMagnitudes);
  if (expression.operator === 'cross') {
    if (operands.length !== 2) throw new Error('Cross product requires two 3D vectors.');
    const vectors = operands.map(operand => {
      const value = operand.evaluate({ numericApproximation: false });
      if (!isFunction(value, 'List') || value.ops.length !== 3) throw new Error('Cross product requires two 3D vectors.');
      const entries = value.ops.map(entry => {
        if (!isFunction(entry, 'List')) return entry;
        if (entry.ops.length !== 1) throw new Error('Cross product requires vectors, not matrices.');
        return entry.ops[0];
      });
      return engine.box(['List', ...entries]);
    });
    return engine.box(['Cross', ...vectors]);
  }
  if (expression.operator === 'Abs' && operands.length === 1) {
    const argument = operands[0].evaluate({ numericApproximation: false });
    if (isFunction(argument, 'List')) return engine.box(['Norm', argument]);
  }
  return operands.some((operand, index) => operand !== expression.ops[index])
    ? engine.box([expression.operator, ...operands])
    : expression;
}

export function exactResult(latex: string, degrees: boolean, previous = '0'): string {
  engine.angularUnit = degrees ? 'deg' : 'rad';
  const source = latex.replace(/\\operatorname\{Ans\}/g, `\\left(${previous}\\right)`);
  const expression = engine.parse(source);
  if (!expression.isValid) throw new Error('Incomplete expression');
  return vectorMagnitudes(expression).evaluate({ numericApproximation: false }).latex;
}

export function evaluateResult(latex: string, degrees: boolean, previous = '0') {
  engine.angularUnit = degrees ? 'deg' : 'rad';
  const source = latex.replace(/\\operatorname\{Ans\}/g, `\\left(${previous}\\right)`);
  const expression = engine.parse(source);
  if (!expression.isValid) throw new Error('Complete the expression first.');
  if (expression.unknowns.includes('x')) {
    if (!isFunction(expression, 'Equal') || expression.ops.length !== 2) throw new Error('');
    if (expression.unknowns.some(symbol => symbol !== 'x')) throw new Error('Use x as the only unknown.');
    const difference = engine.box(['Subtract', expression.ops[0], expression.ops[1]]).simplify();
    const coefficients = difference.polynomialCoefficients('x');
    if (!coefficients || coefficients.length > 3) throw new Error('Supported equations: linear and quadratic equations in x.');
    const all = difference.isEqual(0) === true;
    const roots = all ? [] : expression.solve('x');
    if (roots === null || !Array.isArray(roots)) throw new Error('This equation could not be solved.');
    const solutions = roots.map(root => {
      if (!isExpression(root)) throw new Error('This equation could not be solved.');
      return numericResult(root.evaluate({ numericApproximation: false }), degrees);
    });
    return { exact: '', re: 0, im: 0, polarExact: '', equation: { all, solutions }, vector: undefined, matrix: undefined };
  }
  const exact = vectorMagnitudes(expression).evaluate({ numericApproximation: false });
  if (isFunction(exact, 'List')) {
    const rows = exact.ops.map(entry => isFunction(entry, 'List') ? [...entry.ops] : [entry]);
    if (!rows.length || !rows[0].length || rows.some(row => row.length !== rows[0].length)) throw new Error('Matrix rows must have the same number of entries.');
    if (rows[0].length > 1) {
      const matrix = rows.map(row => row.map(entry => numericResult(entry, degrees)));
      const result = `\\begin{pmatrix}${matrix.map(row => row.map(entry => entry.exact).join('&')).join('\\\\')}\\end{pmatrix}`;
      return { exact: result, re: 0, im: 0, polarExact: result, equation: undefined, vector: undefined, matrix };
    }
    const entries = rows.map(row => row[0]);
    if (!entries.length) throw new Error('Enter at least one vector component.');
    const vector = entries.map(entry => numericResult(entry, degrees));
    const column = `\\begin{pmatrix}${vector.map(entry => entry.exact).join('\\\\')}\\end{pmatrix}`;
    return { exact: column, re: 0, im: 0, polarExact: column, equation: undefined, vector, matrix: undefined };
  }
  return { ...numericResult(exact, degrees), equation: undefined, vector: undefined, matrix: undefined };
}

function numericResult(exact: Expression, degrees: boolean) {
  const numeric = exact.N();
  const re = numeric.re;
  const im = numeric.im;
  if (!Number.isFinite(re) || !Number.isFinite(im)) throw new Error('No finite result. Check the expression and function domain.');
  const magnitude = engine.box(['Abs', exact]).evaluate({ numericApproximation: false }).simplify();
  const phase = re === 0 && im === 0 ? engine.number(0) : engine.box(['Arg', exact]).evaluate({ numericApproximation: false }).simplify();
  let polarExact = `${magnitude.latex}\\,\\angle\\,${phase.latex}^\\circ`;
  if (!degrees) {
    const exponent = phase.isEqual(1) ? 'i' : phase.isEqual(-1) ? '-i' : `i\\left(${phase.latex}\\right)`;
    const radius = isFunction(magnitude, 'Add') ? `\\left(${magnitude.latex}\\right)` : magnitude.latex;
    polarExact = magnitude.isEqual(0) || phase.isEqual(0) ? magnitude.latex : `${magnitude.isEqual(1) ? '' : `${radius}\\,`}e^{${exponent}}`;
  }
  return { exact: exact.latex, re, im, polarExact };
}
