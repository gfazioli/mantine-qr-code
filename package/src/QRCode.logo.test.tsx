import { render } from '@mantine-tests/core';
import React from 'react';
import { isFinderPattern } from './lib/qr-encoder';
import { QRCode } from './QRCode';
import { useQRCodeDownload, type UseQRCodeDownloadReturn } from './use-qr-code-download';

// An all-dark matrix (see __mocks__/qrcode.ts) makes every excavated module a gap in the path.
const mockGlobal = globalThis as { qrMockAllDarkSize?: number };
afterEach(() => {
  delete mockGlobal.qrMockAllDarkSize;
});

function Icon() {
  return (
    <svg data-testid="icon" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
    </svg>
  );
}

function getLogo(container: HTMLElement) {
  return container.querySelector<HTMLElement>('.mantine-QRCode-logo');
}

describe('QRCode logo (#43)', () => {
  it('renders the node in the logo element, after the code, sized like the image', () => {
    const { container } = render(<QRCode value="test" logo={<Icon />} />);
    const root = container.querySelector('.mantine-QRCode-root')!;
    const logo = getLogo(container)!;

    expect(root).toHaveAttribute('data-with-logo');
    expect(logo).toBeInTheDocument();
    expect(logo.querySelector('[data-testid="icon"]')).toBeInTheDocument();
    expect(root.firstElementChild?.tagName.toLowerCase()).toBe('svg');
    expect(root.lastElementChild).toBe(logo);
    // imageSize 0.2 of a 21-module matrix, over a 23-unit viewBox (quiet zone 1).
    expect(Number(logo.style.getPropertyValue('--qr-code-logo-fraction'))).toBeCloseTo(
      (21 * 0.2) / 23
    );
  });

  it('clears the modules behind the logo as it does for an image', () => {
    const quietZone = 1;
    const holes: string[] = [];
    for (const element of ['logo', 'image'] as const) {
      mockGlobal.qrMockAllDarkSize = 25;
      const { container } = render(
        element === 'logo' ? (
          <QRCode value="test" logo={<Icon />} quietZone={quietZone} />
        ) : (
          <QRCode value="test" image="https://example.com/logo.png" quietZone={quietZone} />
        )
      );
      const d = container.querySelector('svg path')?.getAttribute('d') ?? '';
      const drawn = new Set(Array.from(d.matchAll(/M(\d+),(\d+)/g), (m) => `${m[1]},${m[2]}`));
      const missing: string[] = [];
      for (let row = 0; row < 25; row++) {
        for (let col = 0; col < 25; col++) {
          const key = `${col + quietZone},${row + quietZone}`;
          if (!isFinderPattern(row, col, 25) && !drawn.has(key)) {
            missing.push(key);
          }
        }
      }
      expect(missing.length).toBeGreaterThan(0);
      holes.push(missing.join(' '));
    }
    expect(holes[0]).toBe(holes[1]);
  });

  it('keeps the modules with imageExcavate off', () => {
    mockGlobal.qrMockAllDarkSize = 25;
    const { container } = render(<QRCode value="test" logo={<Icon />} imageExcavate={false} />);
    const d = container.querySelector('svg path')?.getAttribute('d') ?? '';
    // 25 × 25 modules minus the three 7 × 7 finder patterns.
    expect(d.match(/M/g)).toHaveLength(25 * 25 - 3 * 49);
  });

  it('ignores the logo when an image is set', () => {
    const { container } = render(
      <QRCode value="test" image="https://example.com/logo.png" logo={<Icon />} />
    );
    expect(getLogo(container)).toBeNull();
    expect(container.querySelector('.mantine-QRCode-root')).not.toHaveAttribute('data-with-logo');
    expect(container.querySelector('image')).toBeInTheDocument();
  });

  it('renders no logo without a node, or for an empty code', () => {
    for (const logo of [null, false, true, undefined, '', [], [null, '']]) {
      const { container } = render(<QRCode value="test" logo={logo} />);
      expect(getLogo(container)).toBeNull();
    }
    const { container } = render(<QRCode value="" logo={<Icon />} />);
    expect(getLogo(container)).toBeNull();
  });

  it('scales imageRadius as for the image', () => {
    const radius = (imageRadius?: string) => {
      const { container } = render(
        <QRCode value="test" logo={<Icon />} imageRadius={imageRadius} />
      );
      return getLogo(container)!.style.getPropertyValue('--qr-code-logo-radius');
    };
    expect(radius()).toBe('');
    expect(radius('50%')).toBe('50%');
    expect(radius('md')).toBe('calc(tan(atan2(var(--mantine-radius-md), 64px)) * 100%)');
  });

  it('leaves the logo out of exports, which still find the code', async () => {
    let api: UseQRCodeDownloadReturn;
    function Harness() {
      api = useQRCodeDownload();
      return <QRCode ref={api.ref} value="test" logo={<Icon />} />;
    }
    render(<Harness />);
    const dataUrl = await api!.getDataUrl({ format: 'svg' });
    const svg = decodeURIComponent(escape(atob(dataUrl.split(',')[1])));
    expect(svg).toContain('aria-label="QR Code: test"');
    expect(svg).not.toContain('<circle');
  });
});
