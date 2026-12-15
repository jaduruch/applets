export type Vector3 = [number, number, number];
export type Matrix3 = [number, number, number, number, number, number, number, number, number];
export const identity3: Matrix3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export function determinant3([a, b, c, d, e, f, g, h, i]: Matrix3) {
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}
export function transform3(matrix: Matrix3, vector: Vector3): Vector3 {
  return [0, 1, 2].map(row => vector.reduce((sum, v, column) => sum + matrix[row * 3 + column] * v, 0)) as Vector3;
}
export function multiply3(a: Matrix3, b: Matrix3): Matrix3 {
  return Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((sum, k) => sum + a[Math.floor(i / 3) * 3 + k] * b[k * 3 + i % 3], 0)) as Matrix3;
}
export function inverse3(matrix: Matrix3): Matrix3 | null {
  const [a, b, c, d, e, f, g, h, i] = matrix;
  const det = determinant3(matrix);
  if (Math.abs(det) <= 1e-12 * Math.max(1, ...matrix.map(Math.abs)) ** 3) return null;
  return [e*i-f*h, c*h-b*i, b*f-c*e, f*g-d*i, a*i-c*g, c*d-a*f, d*h-e*g, b*g-a*h, a*e-b*d].map(v => v / det) as Matrix3;
}
export function power3(matrix: Matrix3, exponent: number): Matrix3 | null {
  if (!Number.isInteger(exponent)) throw new Error('An integer exponent is required.');
  const base = exponent < 0 ? inverse3(matrix) : matrix;
  if (!base) return null;
  let result: Matrix3 = [...identity3];
  for (let i = 0; i < Math.abs(exponent); i++) result = multiply3(result, base);
  return result;
}
export function rotation3(axis: number, degrees: number): Matrix3 {
  const c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180);
  return axis === 0 ? [1,0,0, 0,c,-s, 0,s,c] : axis === 1 ? [c,0,s, 0,1,0, -s,0,c] : [c,-s,0, s,c,0, 0,0,1];
}
