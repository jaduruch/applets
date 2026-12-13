export function calculate(expression: string, degrees = true, answer = 0): number {
  const source = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi')
    .replace(/\b(asin|acos|atan|sqrt|sin|cos|tan|ln|log|abs|exp)(pi|e|ans)\b/gi, '$1 $2');
  const tokens: string[] = [];
  const pattern = /\s*(\d*\.?\d+(?:[eE][+-]?\d+)?|[a-zA-Z]+|[()+\-*/^!%])/gy;
  let offset = 0;
  while (offset < source.trimEnd().length) {
    pattern.lastIndex = offset;
    const match = pattern.exec(source);
    if (!match) throw new Error('Check your expression for unsupported characters.');
    tokens.push(match[1].toLowerCase());
    offset = pattern.lastIndex;
  }
  let index = 0;
  const angle = (n: number) => degrees ? n * Math.PI / 180 : n;
  const inverse = (n: number) => degrees ? n * 180 / Math.PI : n;
  const functions: Record<string, (n: number) => number> = {
    sin: n => Math.sin(angle(n)), cos: n => Math.cos(angle(n)),
    tan: n => { if (Math.abs(Math.cos(angle(n))) < 1e-14) throw new Error('Tangent is undefined at this angle.'); return Math.tan(angle(n)); },
    asin: n => inverse(Math.asin(n)), acos: n => inverse(Math.acos(n)), atan: n => inverse(Math.atan(n)),
    sqrt: Math.sqrt, ln: Math.log, log: Math.log10, abs: Math.abs, exp: Math.exp
  };
  function primary(): number {
    const token = tokens[index++];
    if (!token) throw new Error('Complete the expression first.');
    if (token === '+' || token === '-') return (token === '-' ? -1 : 1) * power();
    if (token === '(') { const n = sum(); close(); return n; }
    if (token === 'pi') return Math.PI;
    if (token === 'e') return Math.E;
    if (token === 'ans') return answer;
    if (functions[token]) {
      if (tokens[index] === '(') {
        index++;
        const n = sum(); close(); return functions[token](n);
      }
      return functions[token](power());
    }
    if (/^\d*\.?\d/.test(token)) return Number(token);
    throw new Error(`Unexpected token: ${token}`);
  }
  function close() { if (tokens[index++] !== ')') throw new Error('Check your parentheses.'); }
  function postfix(): number {
    let n = primary();
    while (tokens[index] === '!' || tokens[index] === '%') {
      if (tokens[index++] === '%') n /= 100;
      else {
        if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('Factorial requires a whole number from 0 to 170.');
        let result = 1;
        for (let i = 2; i <= n; i++) result *= i;
        n = result;
      }
    }
    return n;
  }
  function power(): number { const n = postfix(); return tokens[index] === '^' ? (index++, n ** power()) : n; }
  function product(): number {
    let n = power();
    while (index < tokens.length) {
      const op = tokens[index];
      const implicit = op === '(' || /^[a-z]/.test(op);
      if (op !== '*' && op !== '/' && !implicit) break;
      if (!implicit) index++;
      const right = power();
      if (op === '/' && right === 0) throw new Error('Cannot divide by zero.');
      n = op === '/' ? n / right : n * right;
    }
    return n;
  }
  function sum(): number {
    let n = product();
    while (tokens[index] === '+' || tokens[index] === '-') { const op = tokens[index++]; const right = product(); n = op === '+' ? n + right : n - right; }
    return n;
  }
  if (!tokens.length) throw new Error('Enter an expression first.');
  const result = sum();
  if (index !== tokens.length) throw new Error('Check your expression.');
  if (!Number.isFinite(result)) throw new Error('No finite real result. Check the function domain or size of the result.');
  return Object.is(result, -0) ? 0 : result;
}
