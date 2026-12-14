import QRCodeLib from 'qrcode';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QRMatrix {
  /** 2D boolean matrix: true = dark module */
  modules: boolean[][];
  /** Number of modules per side */
  size: number;
}

/** Surrogate pairs (a whole emoji) and lone surrogates (half of one). */
const SURROGATES_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;

/**
 * Replace lone UTF-16 surrogates with U+FFFD, keeping whole pairs.
 *
 * A string cut with `slice()` in the middle of an emoji leaves a lone surrogate, on which
 * `qrcode` throws (it measures the byte length with `encodeURIComponent`). This is what
 * `String.prototype.toWellFormed()` does, written out because that method needs Safari 16.4 and
 * Firefox 119.
 */
export function replaceLoneSurrogates(value: string): string {
  return value.replace(SURROGATES_REGEX, (match) => (match.length === 2 ? match : '\uFFFD'));
}

/**
 * Generate a QR code matrix from a string value.
 * Returns a 2D boolean array where true = dark module.
 *
 * Throws a `RangeError` when the value does not fit in a version 40 code at the given level;
 * any other error from the encoder is rethrown as it is.
 */
export function generateQRMatrix(
  value: string,
  errorCorrectionLevel: ErrorCorrectionLevel = 'M'
): QRMatrix {
  let segments: ReturnType<typeof QRCodeLib.create>;
  try {
    segments = QRCodeLib.create(replaceLoneSurrogates(value), { errorCorrectionLevel });
  } catch (error) {
    // qrcode throws a plain Error for a value that is too long: "The amount of data is too big
    // to be stored in a QR Code".
    if (error instanceof Error && /too big/i.test(error.message)) {
      throw new RangeError(error.message);
    }
    throw error;
  }
  const { modules } = segments;
  const size = modules.size;
  const data = modules.data;

  const matrix: boolean[][] = [];
  for (let row = 0; row < size; row++) {
    const rowData: boolean[] = [];
    for (let col = 0; col < size; col++) {
      rowData.push(data[row * size + col] === 1);
    }
    matrix.push(rowData);
  }

  return { modules: matrix, size };
}

export interface GetQRCodeMatrixOptions {
  /** Error correction level: L (7%), M (15%), Q (25%), H (30%). Default: 'M' */
  errorCorrectionLevel?: ErrorCorrectionLevel;
}

export interface QRCodeMatrix {
  /** Rows of modules, quiet zone excluded: `true` is a dark module */
  matrix: boolean[][];
  /** Number of modules per side */
  size: number;
}

/**
 * Encode a value into the module matrix the `QRCode` component draws, without rendering it:
 * for custom renderers (canvas, gradients, animation) and for input validation.
 *
 * It applies the component's own input clean-up (lone UTF-16 surrogates become U+FFFD) and its
 * mixed-mode segmentation, so a value gives the same code here as in the component. Throws a
 * `RangeError` when the value does not fit in a version 40 code at the given level, and an
 * `Error` for an empty string.
 */
export function getQRCodeMatrix(value: string, options?: GetQRCodeMatrixOptions): QRCodeMatrix {
  const { modules, size } = generateQRMatrix(value, options?.errorCorrectionLevel);
  return { matrix: modules, size };
}

/**
 * Check if a module at (row, col) is part of a finder pattern.
 * Finder patterns are 7x7 squares at three corners of the QR code.
 */
export function isFinderPattern(row: number, col: number, matrixSize: number): boolean {
  // Top-left
  if (row < 7 && col < 7) {
    return true;
  }
  // Top-right
  if (row < 7 && col >= matrixSize - 7) {
    return true;
  }
  // Bottom-left
  if (row >= matrixSize - 7 && col < 7) {
    return true;
  }
  return false;
}
