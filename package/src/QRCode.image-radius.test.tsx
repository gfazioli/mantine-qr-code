import { render } from '@mantine-tests/core';
import React from 'react';
import { QRCode, type QRCodeBaseProps } from './QRCode';

const IMAGE = 'https://example.com/logo.png';

// The qrcode mock (see __mocks__/qrcode.ts) returns a 21-module matrix, or an all-dark one of this size
const mockGlobal = globalThis as { qrMockAllDarkSize?: number };
afterEach(() => {
  delete mockGlobal.qrMockAllDarkSize;
});
const MATRIX_SIDES = [21, 41];

/** Mantine's default theme radii, in px: what `var(--mantine-radius-*)` resolves to. */
const THEME_RADIUS_PX = { xs: 2, sm: 4, md: 8, lg: 16, xl: 32 } as const;

function renderImage(imageRadius?: QRCodeBaseProps['imageRadius'], matrixSide = 21) {
  mockGlobal.qrMockAllDarkSize = matrixSide;
  const { container } = render(
    <QRCode value="test" image={IMAGE} errorCorrectionLevel="H" imageRadius={imageRadius} />
  );
  const viewBoxSide = Number(
    container.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[2]
  );
  // Default quietZone 1 on each side, default imageSize 0.2 of the matrix
  expect(viewBoxSide).toBe(matrixSide + 2);
  const imageSide = matrixSide * 0.2;
  const clipPath = container.querySelector('image')!.getAttribute('clip-path')!;
  return { imageSide, clipPath };
}

/** The radius and the scale factor of a `inset(0 round calc(<radius> * <factor>))` clip. */
function parseClip(clipPath: string) {
  const match = clipPath.match(/^inset\(0 round calc\((.+) \* ([\d.]+)\)\)$/);
  expect(match).not.toBeNull();
  return { radius: match![1], factor: Number(match![2]) };
}

/** The clip radius in modules, for a theme radius key. */
function themeRadiusInModules(clipPath: string) {
  const { radius, factor } = parseClip(clipPath);
  const key = radius.match(/^var\(--mantine-radius-(\w+)\)$/)![1];
  return THEME_RADIUS_PX[key as keyof typeof THEME_RADIUS_PX] * factor;
}

describe('QRCode imageRadius', () => {
  it.each(MATRIX_SIDES)(
    'md rounds the image as it rounds a 64px square, not into a circle (%i-module matrix)',
    (matrixSide) => {
      const { imageSide, clipPath } = renderImage('md', matrixSide);
      const radius = themeRadiusInModules(clipPath);
      expect(radius / imageSide).toBeCloseTo(8 / 64, 4);
      expect(radius).toBeLessThan(imageSide / 2);
    }
  );

  it.each(MATRIX_SIDES)('xl makes the image a circle (%i-module matrix)', (matrixSide) => {
    const { imageSide, clipPath } = renderImage('xl', matrixSide);
    expect(themeRadiusInModules(clipPath) / imageSide).toBeCloseTo(0.5, 4);
  });

  it('scales a number as pixels on the same 64px square', () => {
    const { imageSide, clipPath } = renderImage(8);
    const { radius, factor } = parseClip(clipPath);
    expect(radius).toBe('calc(0.5rem * var(--mantine-scale))');
    expect((8 * factor) / imageSide).toBeCloseTo(8 / 64, 4);
  });

  it('keeps a percentage, which is already relative to the image', () => {
    expect(renderImage('50%').clipPath).toBe('inset(0 round 50%)');
  });

  it('does not round the image without imageRadius', () => {
    expect(renderImage().clipPath).toBe('inset(0 round 0)');
  });
});
