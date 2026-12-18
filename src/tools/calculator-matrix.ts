export type Matrix = number[][];
export const MATRIX_SIZE = 99;
export class MatrixError extends Error {}

export function matrixSize(n: number): number {
  if (!Number.isInteger(n) || n < 1 || n > MATRIX_SIZE)
    throw new MatrixError(`Use a matrix dimension from 1 to ${MATRIX_SIZE}.`);
  return n;
}

export function makeMatrix(rows: number, cols: number, cell: (row: number, col: number) => number): Matrix {
  return Array.from({ length: matrixSize(rows) }, (_, row) =>
    Array.from({ length: matrixSize(cols) }, (_, col) => cell(row, col)),
  );
}

export const isMatrix = (value: unknown): value is Matrix => {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MATRIX_SIZE &&
    Array.isArray(value[0]) &&
    value[0].length > 0 &&
    value[0].length <= MATRIX_SIZE &&
    value.every(
      (row) =>
        Array.isArray(row) &&
        row.length === value[0].length &&
        row.every((cell) => typeof cell === 'number' && Number.isFinite(cell)),
    )
  );
};

export const identity = (size: number): Matrix => makeMatrix(size, size, (r, c) => +(r === c));
export const transpose = (matrix: Matrix): Matrix =>
  makeMatrix(matrix[0]!.length, matrix.length, (r, c) => matrix[c]![r]!);
export function augment(left: Matrix, right: Matrix): Matrix {
  if (left.length !== right.length) throw new MatrixError('Both matrices must have the same number of rows.');
  matrixSize(left[0]!.length + right[0]!.length);
  return left.map((row, r) => row.concat(right[r]!));
}

export function matrixArithmetic(left: Matrix, right: Matrix, op: string): Matrix {
  if (op === '×') {
    if (left[0]!.length !== right.length)
      throw new MatrixError('The first matrix needs as many columns as the second has rows.');
    return makeMatrix(left.length, right[0]!.length, (r, c) =>
      left[r]!.reduce((sum, x, i) => sum + x * right[i]![c]!, 0),
    );
  }
  if (left.length !== right.length || left[0]!.length !== right[0]!.length)
    throw new MatrixError('Both matrices must have the same dimensions.');
  return left.map((row, r) => row.map((value, c) => value + (op === '+' ? 1 : -1) * right[r]![c]!));
}

function eliminate(input: Matrix, columns: number, reduce: boolean) {
  const matrix = input.map((row) => row.slice());
  const scales = Array.from({ length: columns }, (_, c) => Math.max(...matrix.map((row) => Math.abs(row[c]!))));
  let rank = 0;
  let determinant = 1;
  for (let c = 0; c < columns && rank < matrix.length; c++) {
    let pivot = rank;
    for (let r = rank + 1; r < matrix.length; r++) {
      if (Math.abs(matrix[r]![c]!) > Math.abs(matrix[pivot]![c]!)) pivot = r;
    }
    const p = matrix[pivot]![c]!;
    if (Math.abs(p) <= scales[c]! * matrix.length * Number.EPSILON) continue;
    if (rank !== pivot) {
      [matrix[rank], matrix[pivot]] = [matrix[pivot]!, matrix[rank]!];
      determinant = -determinant;
    }
    determinant *= p;
    const basis = matrix[rank]!;
    for (let j = c; j < basis.length; j++) basis[j] = basis[j]! / p;
    for (let r = reduce ? 0 : rank + 1; r < matrix.length; r++) {
      if (r === rank) continue;
      const row = matrix[r]!;
      const multiple = row[c]!;
      row[c] = 0;
      for (let j = c + 1; j < row.length; j++) row[j] = row[j]! - multiple * basis[j]!;
    }
    rank++;
  }
  return { matrix, rank, determinant };
}

export const echelon = (matrix: Matrix, reduce: boolean) => eliminate(matrix, matrix[0]!.length, reduce).matrix;
function square(matrix: Matrix) {
  if (matrix.length !== matrix[0]!.length) throw new MatrixError('Use a square matrix.');
  return matrix.length;
}

export function determinant(matrix: Matrix): number {
  const size = square(matrix);
  const result = eliminate(matrix, size, false);
  return result.rank === size ? result.determinant : 0;
}

function inverse(matrix: Matrix): Matrix {
  const size = square(matrix);
  const units = identity(size);
  const result = eliminate(
    matrix.map((row, r) => row.concat(units[r]!)),
    size,
    true,
  );
  if (result.rank !== size) throw new MatrixError('This matrix is singular, so it has no inverse.');
  return result.matrix.map((row) => row.slice(size));
}

export function matrixPower(matrix: Matrix, exponent: number): Matrix {
  const size = square(matrix);
  if (!Number.isSafeInteger(exponent)) throw new MatrixError('A matrix exponent must be a whole number.');
  let base = exponent < 0 ? inverse(matrix) : matrix;
  let result = identity(size);
  for (let power = Math.abs(exponent); power; power = Math.floor(power / 2)) {
    if (power % 2) result = matrixArithmetic(result, base, '×');
    if (power > 1) base = matrixArithmetic(base, base, '×');
  }
  return result;
}

export function matrixRow(matrix: Matrix, action: string, first: number, second: number, factor: number): Matrix {
  const rows = matrix.length;
  if (!Number.isInteger(first) || first < 1 || first > rows || !Number.isInteger(second) || second < 1 || second > rows)
    throw new MatrixError('Choose row numbers within the matrix.');
  if (action === 'rowSwap') {
    const swapped = matrix.slice();
    [swapped[first - 1], swapped[second - 1]] = [matrix[second - 1]!, matrix[first - 1]!];
    return swapped;
  }
  return matrix.map((row, r) => {
    if (r !== second - 1) return row;
    if (action === '*row') return row.map((value) => factor * value);
    return row.map((value, c) => value + factor * matrix[first - 1]![c]!);
  });
}
