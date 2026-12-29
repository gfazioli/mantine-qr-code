import { MantineProvider } from '@mantine/core';
import { render } from '@testing-library/react';
import React from 'react';
import { generateQRMatrix } from './lib/qr-encoder';
import { computeRadiusInsetPx, getRadiusInsetCss, getQuietZone } from './lib/utils';
import { QRCode } from './QRCode';

function wrap(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

function rootOf(container: HTMLElement) {
  return container.querySelector('.mantine-QRCode-root') as HTMLElement;
}

describe('computeRadiusInsetPx (#55)', () => {
  it('covers the diagonal reach of radius with padding + quiet zone after padding', () => {
    const radiusPx = 32;
    const sizePx = 160;
    const matrixSize = 25;
    const quietZone = 1;
    const p = computeRadiusInsetPx(radiusPx, sizePx, matrixSize, quietZone);
    expect(p).toBeGreaterThan(0);

    const U = matrixSize + 2 * quietZone;
    const moduleAfterPadding = (sizePx - 2 * p) / U;
    expect(p + quietZone * moduleAfterPadding).toBeGreaterThanOrEqual(0.2929 * radiusPx - 1e-9);
  });

  it('is 0 when the radius does not reach the code', () => {
    expect(computeRadiusInsetPx(16, 160, 25, 1)).toBe(0);
  });
});

describe('getRadiusInsetCss (#55)', () => {
  it('emits a max(0px, calc(...)) expression with theme radius and matrix sizes', () => {
    const css = getRadiusInsetCss('xl', 25, 1);
    expect(css).toContain('max(0px, calc(');
    expect(css).toContain('0.2929');
    expect(css).toContain('var(--qr-code-size)');
    expect(css).toContain('/ 25)');
    expect(css).toMatch(/\* 27/);
  });

  it('rewrites a percentage radius against --qr-code-size', () => {
    const css = getRadiusInsetCss('50%', 21, 1);
    expect(css).toContain('calc(var(--qr-code-size) * 50 / 100)');
  });
});

describe('QRCode radiusInset (#55)', () => {
  it('adds data-radius-inset and --qr-code-inset when radiusInset and radius are set', () => {
    const { container } = wrap(
      <QRCode value="https://mantine.dev" size="md" radius="xl" radiusInset />
    );
    const root = rootOf(container);
    expect(root).toHaveAttribute('data-radius-inset');
    const inset = root.style.getPropertyValue('--qr-code-inset');
    expect(inset).toMatch(/^max\(0px, calc\(/);

    const { size: matrixSize } = generateQRMatrix('https://mantine.dev', 'M');
    const qz = getQuietZone(1);
    expect(inset).toBe(getRadiusInsetCss('xl', matrixSize, qz));
  });

  it('leaves markup unchanged without radiusInset', () => {
    const { container } = wrap(<QRCode value="test" size="md" radius="xl" />);
    const root = rootOf(container);
    expect(root).not.toHaveAttribute('data-radius-inset');
    expect(root.style.getPropertyValue('--qr-code-inset')).toBe('');
  });

  it('leaves markup unchanged without radius', () => {
    const { container } = wrap(<QRCode value="test" size="md" radiusInset />);
    const root = rootOf(container);
    expect(root).not.toHaveAttribute('data-radius-inset');
    expect(root.style.getPropertyValue('--qr-code-inset')).toBe('');
  });

  it('keeps a transparent padding area when background is transparent', () => {
    const { container } = wrap(
      <QRCode value="test" size="md" radius="xl" radiusInset background="transparent" />
    );
    const root = rootOf(container);
    expect(root).toHaveAttribute('data-radius-inset');
    expect(
      root.style.getPropertyValue('--qr-code-background').trim() ||
        getComputedStyle(root).getPropertyValue('--qr-code-background').trim()
    ).toBe('transparent');
  });
});
