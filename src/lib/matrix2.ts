export type Matrix2 = [number, number, number, number];
export type Vector2 = [number, number];
export const identity: Matrix2 = [1, 0, 0, 1];
export const determinant = ([a, b, c, d]: Matrix2) => a * d - b * c;
export const transform = ([a, b, c, d]: Matrix2, [x, y]: Vector2): Vector2 => [a * x + b * y, c * x + d * y];
export function multiply([a, b, c, d]: Matrix2, [e, f, g, h]: Matrix2): Matrix2 {
  return [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
}
export function inverse(matrix: Matrix2): Matrix2 | null {
  const [a, b, c, d] = matrix;
  const det = determinant(matrix);
  if (Math.abs(det) <= 1e-12 * Math.max(1, ...matrix.map(Math.abs)) ** 2) return null;
  return [d / det, -b / det, -c / det, a / det];
}
export function power(matrix: Matrix2, exponent: number): Matrix2 | null {
  if (!Number.isInteger(exponent)) throw new Error('An integer exponent is required.');
  const base = exponent < 0 ? inverse(matrix) : matrix;
  if (!base) return null;
  let result: Matrix2 = [...identity];
  for (let i = 0; i < Math.abs(exponent); i++) result = multiply(result, base);
  return result;
}
export function interpolate(matrix: Matrix2, progress: number): Matrix2 {
  return matrix.map((value, i) => identity[i] + (value - identity[i]) * progress) as Matrix2;
}
