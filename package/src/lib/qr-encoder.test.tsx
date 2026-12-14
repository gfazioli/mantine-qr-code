import { render } from '@mantine-tests/core';
import React from 'react';
import { QRCode } from '../QRCode';
import { getQRCodeMatrix, replaceLoneSurrogates } from './qr-encoder';
import { TextEncoder } from 'util';

// These tests need real matrices: the jest mock of `qrcode` ignores its input (see
// __mocks__/qrcode.ts). The real library needs TextEncoder, which jsdom lacks.
const mockGlobal = globalThis as { qrMockUseReal?: boolean };
beforeAll(() => {
  Object.assign(globalThis, { TextEncoder });
  mockGlobal.qrMockUseReal = true;
});
afterAll(() => {
  delete mockGlobal.qrMockUseReal;
});

describe('getQRCodeMatrix (#46)', () => {
  it('returns the matrix and its size', () => {
    const { matrix, size } = getQRCodeMatrix('https://mantine.dev');
    expect(size).toBe(matrix.length);
    expect(matrix.every((row) => row.length === size)).toBe(true);
    // The top-left finder pattern: a dark corner module.
    expect(matrix[0][0]).toBe(true);
  });

  it('keeps the mixed-mode segmentation', () => {
    const { size } = getQRCodeMatrix(
      'https://shop.example.com/order/12345678901234567890123456789012',
      { errorCorrectionLevel: 'M' }
    );
    expect(size).toBe(33);
  });

  it('throws a RangeError for a value too long for a code', () => {
    expect(() => getQRCodeMatrix('a'.repeat(3000), { errorCorrectionLevel: 'M' })).toThrow(
      RangeError
    );
  });

  it('throws for an empty string', () => {
    expect(() => getQRCodeMatrix('')).toThrow('No input text');
  });

  it('follows the error correction level', () => {
    const low = getQRCodeMatrix('a'.repeat(100), { errorCorrectionLevel: 'L' }).size;
    const high = getQRCodeMatrix('a'.repeat(100), { errorCorrectionLevel: 'H' }).size;
    expect(high).toBeGreaterThan(low);
  });
});

describe('lone surrogates (#48)', () => {
  const half = 'hi 🚀'.slice(0, 4);

  it('replaces a lone surrogate and keeps whole pairs', () => {
    expect(replaceLoneSurrogates(half)).toBe('hi �');
    expect(replaceLoneSurrogates('\uDE80 x')).toBe('� x');
    expect(replaceLoneSurrogates('hi 🚀')).toBe('hi 🚀');
  });

  it('encodes a whole emoji exactly as the library does', () => {
    const library = jest.requireActual('qrcode').create('hi 🚀', { errorCorrectionLevel: 'M' });
    const { matrix, size } = getQRCodeMatrix('hi 🚀');
    expect(size).toBe(library.modules.size);
    expect(matrix.flat().map(Number)).toEqual(Array.from(library.modules.data));
  });

  it('renders a value cut in the middle of an emoji, keeping the original name', () => {
    const { container } = render(<QRCode value={half} />);
    const svg = container.querySelector('svg')!;
    expect(svg.querySelector('path')).toBeInTheDocument();
    expect(svg).toHaveAttribute('aria-label', `QR Code: ${half}`);
  });
});
