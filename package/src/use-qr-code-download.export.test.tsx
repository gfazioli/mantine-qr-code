import { render } from '@mantine-tests/core';
import React from 'react';
import { QRCode } from './QRCode';
import {
  getRasterSide,
  resolveExportResolution,
  useQRCodeDownload,
  type UseQRCodeDownloadOptions,
  type UseQRCodeDownloadReturn,
} from './use-qr-code-download';

// The mock matrix is 21 modules a side; with the default quiet zone the viewBox is 23 units.
const VIEWBOX_SIDE = 23;

let api: UseQRCodeDownloadReturn;

function Harness({
  options,
  ...props
}: { options?: UseQRCodeDownloadOptions } & Record<string, unknown>) {
  api = useQRCodeDownload(options);
  return <QRCode ref={api.ref} value="test" {...props} />;
}

function parseSvg(dataUrl: string): SVGSVGElement {
  const text = decodeURIComponent(escape(atob(dataUrl.split(',')[1])));
  // jsdom's XMLSerializer writes xmlns twice, which DOMParser rejects; the HTML parser does not.
  const host = document.createElement('div');
  host.innerHTML = text;
  return host.querySelector('svg')!;
}

/** jsdom has no canvas and loads no image: stand-ins that record what the hook asks for. */
function stubRaster({ blob = new Blob(['png'], { type: 'image/png' }) as Blob | null } = {}) {
  const canvases: HTMLCanvasElement[] = [];
  const order: string[] = [];
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement
  ) {
    canvases.push(this);
    return { fillRect: jest.fn(), drawImage: jest.fn(), fillStyle: '' } as never;
  });
  jest
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockImplementation(() => 'data:image/png;base64,AAAA');
  jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
    setTimeout(() => {
      order.push('blob');
      callback(blob);
    }, 0);
  });
  jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    order.push(`click:${this.download}`);
  });
  Object.assign(URL, { createObjectURL: jest.fn(() => 'blob:qr'), revokeObjectURL: jest.fn() });

  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) {
      setTimeout(() => this.onload?.(), 0);
    }
  }
  const originalImage = global.Image;
  global.Image = FakeImage as unknown as typeof Image;
  return { canvases, order, restore: () => (global.Image = originalImage) };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('export size (#54)', () => {
  it('resolves the call size, the call scale, the hook size, the hook scale, then 4', () => {
    expect(resolveExportResolution({ size: 1024, scale: 2 }, { size: 512, scale: 8 })).toEqual({
      size: 1024,
    });
    expect(resolveExportResolution({ scale: 2 }, { size: 512, scale: 8 })).toEqual({ scale: 2 });
    expect(resolveExportResolution({}, { size: 512, scale: 8 })).toEqual({ size: 512 });
    expect(resolveExportResolution(undefined, { scale: 8 })).toEqual({ scale: 8 });
    expect(resolveExportResolution(undefined, {})).toEqual({ scale: 4 });
  });

  it('ignores a size that is not a positive finite number', () => {
    for (const size of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(resolveExportResolution({ size }, { scale: 4 })).toEqual({ scale: 4 });
      expect(resolveExportResolution(undefined, { size, scale: 4 })).toEqual({ scale: 4 });
    }
  });

  it('sizes the canvas in pixels, rounded, or in modules', () => {
    expect(getRasterSide(31, { size: 1024 })).toBe(1024);
    expect(getRasterSide(31, { size: 1023.6 })).toBe(1024);
    expect(getRasterSide(31, { scale: 4 })).toBe(124);
  });

  it('gives a PNG the requested side, and keeps viewBox × scale without one', async () => {
    const raster = stubRaster();
    try {
      render(<Harness />);
      await api.getDataUrl({ format: 'png', size: 1024 });
      await api.getDataUrl({ format: 'png' });
      await api.getDataUrl({ format: 'jpeg', scale: 10 });
      expect(raster.canvases.map((canvas) => canvas.width)).toEqual([
        1024,
        VIEWBOX_SIDE * 4,
        VIEWBOX_SIDE * 10,
      ]);
      expect(raster.canvases.every((canvas) => canvas.width === canvas.height)).toBe(true);
    } finally {
      raster.restore();
    }
  });

  it('sizes an SVG with width and height, keeping the viewBox', async () => {
    render(<Harness />);
    const sized = parseSvg(await api.getDataUrl({ format: 'svg', size: 1024 }));
    expect(sized.getAttribute('width')).toBe('1024');
    expect(sized.getAttribute('height')).toBe('1024');
    expect(sized.getAttribute('viewBox')).toBe(`0 0 ${VIEWBOX_SIDE} ${VIEWBOX_SIDE}`);

    const plain = parseSvg(await api.getDataUrl({ format: 'svg' }));
    expect(plain.hasAttribute('width')).toBe(false);
    expect(plain.hasAttribute('height')).toBe(false);
  });

  it('takes the size from the hook options', async () => {
    render(<Harness options={{ size: 512 }} />);
    const svg = parseSvg(await api.getDataUrl({ format: 'svg' }));
    expect(svg.getAttribute('width')).toBe('512');
  });
});

describe('exported fills (#60)', () => {
  /** What a browser computes for each element, keyed by the element's selector class. */
  const COMPUTED: Record<string, Partial<CSSStyleDeclaration>> = {
    background: { fill: 'rgba(0, 0, 0, 0)' },
    modules: { fill: 'rgb(31, 31, 31)' },
    finderOuter: { fill: 'rgba(10, 20, 30, 0.5)', fillOpacity: '0.5' },
    finderInner: { fill: 'rgb(25, 113, 194)', stroke: 'url("#ring")', strokeWidth: '0.5px' },
    finderPattern: { opacity: '0.8' },
  };

  /** `everywhere` is merged into every element's computed style, after its own. */
  function stubComputedStyle(everywhere: Partial<CSSStyleDeclaration> = {}) {
    jest.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
      const selector = Object.keys(COMPUTED).find((key) =>
        element.classList.contains(`mantine-QRCode-${key}`)
      );
      return {
        opacity: '1',
        fill: 'rgb(0, 0, 0)',
        fillOpacity: '1',
        stroke: 'none',
        strokeOpacity: '1',
        strokeWidth: '1px',
        clipPath: 'none',
        getPropertyValue: () => '',
        ...(selector ? COMPUTED[selector] : {}),
        ...everywhere,
      } as unknown as CSSStyleDeclaration;
    });
  }

  it('writes each computed paint on the matching node of the file', async () => {
    render(<Harness />);
    stubComputedStyle();
    const svg = parseSvg(await api.getDataUrl({ format: 'svg' }));

    expect(svg.querySelector('rect')?.getAttribute('fill')).toBe('none');
    const [modules] = Array.from(svg.querySelectorAll('svg > path'));
    expect(modules.getAttribute('fill')).toBe('rgb(31, 31, 31)');
    expect(modules.hasAttribute('fill-opacity')).toBe(false);

    const groups = Array.from(svg.querySelectorAll('g'));
    expect(groups).toHaveLength(3);
    for (const group of groups) {
      expect(group.getAttribute('opacity')).toBe('0.8');
      const [outer, inner] = Array.from(group.querySelectorAll('path'));
      expect(outer.getAttribute('fill')).toBe('rgb(10, 20, 30)');
      expect(outer.getAttribute('fill-opacity')).toBe('0.25');
      expect(inner.getAttribute('fill')).toBe('rgb(25, 113, 194)');
      expect(inner.getAttribute('stroke')).toBe('url("#ring")');
      expect(inner.getAttribute('stroke-width')).toBe('0.5px');
    }
  });

  it('leaves no class or style attribute in the file', async () => {
    render(<Harness styles={{ svg: { opacity: 0.9 }, modules: { fill: 'red' } }} />);
    stubComputedStyle();
    const svg = parseSvg(await api.getDataUrl({ format: 'svg' }));
    for (const element of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
      expect(element.hasAttribute('class')).toBe(false);
      expect(element.hasAttribute('style')).toBe(false);
    }
  });

  it('exports a code hidden as a whole as visible', async () => {
    render(<Harness />);
    // `visibility` is inherited: a hidden ancestor makes every element compute `hidden`.
    stubComputedStyle({ visibility: 'hidden' });
    const svg = parseSvg(await api.getDataUrl({ format: 'svg' }));
    for (const element of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
      expect(element.hasAttribute('visibility')).toBe(false);
    }
  });

  it('keeps a filter, stroke details and visibility, and drops hidden elements', async () => {
    COMPUTED.modules = {
      fill: 'rgb(31, 31, 31)',
      stroke: 'rgb(0, 0, 0)',
      strokeLinejoin: 'round',
      strokeDasharray: '1px, 2px',
    };
    COMPUTED.background = { fill: 'rgb(255, 255, 255)', filter: 'grayscale(1)' };
    COMPUTED.finderInner = { display: 'none' };
    COMPUTED.finderOuter = { visibility: 'hidden' };
    try {
      render(<Harness />);
      stubComputedStyle();
      const svg = parseSvg(await api.getDataUrl({ format: 'svg' }));

      expect(svg.querySelector('rect')?.getAttribute('style')).toBe('filter: grayscale(1)');
      const [modules] = Array.from(svg.querySelectorAll('svg > path'));
      expect(modules.getAttribute('stroke-linejoin')).toBe('round');
      expect(modules.getAttribute('stroke-dasharray')).toBe('1px, 2px');
      expect(modules.hasAttribute('stroke-linecap')).toBe(false);
      for (const group of Array.from(svg.querySelectorAll('g'))) {
        const paths = Array.from(group.querySelectorAll('path'));
        expect(paths).toHaveLength(1);
        expect(paths[0].getAttribute('visibility')).toBe('hidden');
      }
    } finally {
      COMPUTED.modules = { fill: 'rgb(31, 31, 31)' };
      COMPUTED.background = { fill: 'rgba(0, 0, 0, 0)' };
      COMPUTED.finderInner = {
        fill: 'rgb(25, 113, 194)',
        stroke: 'url("#ring")',
        strokeWidth: '0.5px',
      };
      COMPUTED.finderOuter = { fill: 'rgba(10, 20, 30, 0.5)', fillOpacity: '0.5' };
    }
  });

  it('falls back to the code colors where nothing was computed', async () => {
    render(<Harness />);
    const svg = parseSvg(await api.getDataUrl({ format: 'svg' }));
    expect(svg.querySelector('rect')?.getAttribute('fill')).toBeTruthy();
    for (const path of Array.from(svg.querySelectorAll('path'))) {
      expect(path.getAttribute('fill')).toBeTruthy();
    }
  });
});

describe('awaitable download (#62)', () => {
  it('resolves after the file is handed to the browser', async () => {
    const raster = stubRaster();
    try {
      render(<Harness />);
      await api.download({ format: 'png', fileName: 'code' });
      expect(raster.order).toEqual(['blob', 'click:code.png']);
    } finally {
      raster.restore();
    }
  });

  it('rejects when the canvas cannot be encoded', async () => {
    const raster = stubRaster({ blob: null });
    try {
      render(<Harness />);
      await expect(api.download({ format: 'webp' })).rejects.toThrow('image/webp');
      expect(raster.order).toEqual(['blob']);
    } finally {
      raster.restore();
    }
  });
});

describe('copy to the clipboard (#62)', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
    Reflect.deleteProperty(globalThis, 'ClipboardItem');
  });

  it('rejects with a clear message without the Clipboard API', async () => {
    render(<Harness />);
    await expect(api.copy()).rejects.toThrow('Clipboard API');
  });

  it('writes a PNG at once, with the image as a promise', async () => {
    const raster = stubRaster();
    try {
      const write = jest.fn(async (items: { items: Record<string, Promise<Blob>> }[]) => {
        await items[0].items['image/png'];
      });
      Object.defineProperty(navigator, 'clipboard', { value: { write }, configurable: true });
      Object.assign(globalThis, {
        ClipboardItem: class {
          constructor(public items: Record<string, Promise<Blob>>) {}
        },
      });

      render(<Harness options={{ size: 256 }} />);
      const copied = api.copy();
      // Called in the same task as the click, before the PNG exists.
      expect(write).toHaveBeenCalledTimes(1);
      expect(raster.order).toEqual([]);
      await copied;

      const blob = await write.mock.calls[0][0][0].items['image/png'];
      expect(blob.type).toBe('image/png');
      expect(raster.canvases[0].width).toBe(256);
    } finally {
      raster.restore();
    }
  });

  it('rejects when the write is denied', async () => {
    const raster = stubRaster();
    try {
      const denied = new DOMException('Write permission denied.', 'NotAllowedError');
      Object.defineProperty(navigator, 'clipboard', {
        value: { write: jest.fn(async () => Promise.reject(denied)) },
        configurable: true,
      });
      Object.assign(globalThis, { ClipboardItem: class {} });
      render(<Harness />);
      await expect(api.copy()).rejects.toBe(denied);
    } finally {
      raster.restore();
    }
  });
});
