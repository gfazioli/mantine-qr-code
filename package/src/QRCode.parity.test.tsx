import { render } from '@mantine-tests/core';
import { QRCode as CoreQRCode } from '@mantine/core';
import React from 'react';
import { QRCode, type QRCodeProps } from './QRCode';

const mockGlobal = globalThis as { qrMockThrow?: Error };

afterEach(() => {
  delete mockGlobal.qrMockThrow;
  jest.restoreAllMocks();
});

const SELECTORS = [
  'root',
  'svg',
  'background',
  'modules',
  'finderPattern',
  'finderOuter',
  'finderInner',
  'image',
] as const;

function attributesFor(selectors: readonly string[]) {
  return Object.fromEntries(selectors.map((selector) => [selector, { 'data-attr': selector }]));
}

describe('QRCode attributes (#45)', () => {
  it('puts the attributes of each selector on its element', () => {
    // With excavation on, every data module of the mock falls inside the cleared square and
    // the modules path is not rendered: keep the modules under the image.
    const { container } = render(
      <QRCode
        value="test"
        image="https://example.com/logo.png"
        imageExcavate={false}
        attributes={attributesFor(SELECTORS)}
      />
    );

    for (const selector of SELECTORS) {
      const elements = container.querySelectorAll(`[data-attr="${selector}"]`);
      expect(elements.length).toBeGreaterThan(0);
      elements.forEach((element) => {
        expect(element).toHaveClass(`mantine-QRCode-${selector}`);
      });
    }
    expect(container.querySelectorAll('[data-attr="finderPattern"]')).toHaveLength(3);
  });

  it('never puts an attributes attribute on the root', () => {
    const { container } = render(
      <QRCode value="test" attributes={{ root: { 'data-x': '1' } } as QRCodeProps['attributes']} />
    );
    const root = container.querySelector('.mantine-QRCode-root')!;
    expect(root).not.toHaveAttribute('attributes');
    expect(root).toHaveAttribute('data-x', '1');
  });

  it('lets attributes.svg hide the code or rename it', () => {
    const { container: hidden } = render(
      <QRCode value="test" attributes={{ svg: { 'aria-hidden': true } }} />
    );
    expect(hidden.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    const { container: named } = render(
      <QRCode value="test" attributes={{ svg: { 'aria-label': 'Wi-Fi network' } }} />
    );
    expect(named.querySelector('svg')).toHaveAttribute('aria-label', 'Wi-Fi network');
  });
});

describe('QRCode accessible name (#44, opt-in until the next major)', () => {
  it('keeps the default name on the SVG', () => {
    const { container } = render(<QRCode value="https://mantine.dev" />);
    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-label',
      'QR Code: https://mantine.dev'
    );
  });

  it('still passes aria-label to the root, as before', () => {
    const { container } = render(<QRCode value="https://mantine.dev" aria-label="Link" />);
    expect(container.querySelector('.mantine-QRCode-root')).toHaveAttribute('aria-label', 'Link');
    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-label',
      'QR Code: https://mantine.dev'
    );
  });
});

describe('QRCode empty state (#51)', () => {
  it('renders an empty value as a named image', () => {
    const { container } = render(<QRCode value="" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', 'QR Code');
    expect(svg).toHaveAttribute('xmlns', 'http://www.w3.org/2000/svg');
    expect(container.querySelector('.mantine-QRCode-root')).toHaveAttribute('data-empty');
  });

  it('renders a value too long for a code as a named image, without logging', () => {
    mockGlobal.qrMockThrow = new Error('The amount of data is too big to be stored in a QR Code');
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const value = 'a'.repeat(3000);
    const { container } = render(<QRCode value={value} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', `QR Code: ${value}`);
    expect(svg.querySelector('path')).toBeNull();
    expect(container.querySelector('.mantine-QRCode-root')).toHaveAttribute('data-empty');
    expect(error).not.toHaveBeenCalled();
  });

  it('logs an unexpected encoder error in development and still renders an empty code (#53)', () => {
    mockGlobal.qrMockThrow = new TypeError('boom');
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<QRCode value="test" />);
    expect(container.querySelector('.mantine-QRCode-root')).toHaveAttribute('data-empty');
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[QRCode]'), expect.any(TypeError));
  });

  it('leaves a drawn code without the new attributes', () => {
    const { container } = render(<QRCode value="test" />);
    const root = container.querySelector('.mantine-QRCode-root')!;
    expect(root).not.toHaveAttribute('data-empty');
    expect(root).not.toHaveAttribute('data-with-logo');
    expect(root.querySelector('.mantine-QRCode-logo')).toBeNull();
  });
});

describe('QRCode quietZone (#52)', () => {
  // The mock matrix is 21 modules a side.
  function render21(quietZone: number) {
    const { container } = render(<QRCode value="test" quietZone={quietZone} />);
    const svg = container.querySelector('svg')!;
    const coordinates = Array.from(container.querySelectorAll('path'))
      .map((path) => path.getAttribute('d') ?? '')
      .join(' ');
    return { viewBox: svg.getAttribute('viewBox'), coordinates };
  }

  it('renders a negative quiet zone like 0', () => {
    const { viewBox, coordinates } = render21(-2);
    expect(viewBox).toBe('0 0 21 21');
    // Absolute moves only: relative segments such as `h-1` are negative by design.
    expect(coordinates).not.toMatch(/M-\d|M\d+(\.\d+)?,-\d/);
    expect(render21(-2).coordinates).toBe(render21(0).coordinates);
  });

  it('renders NaN and Infinity like the default, without a React warning', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(render21(Number.NaN)).toEqual(render21(1));
    expect(render21(Number.POSITIVE_INFINITY)).toEqual(render21(1));
    expect(render21(Number.NaN).viewBox).toBe('0 0 23 23');
    expect(error).not.toHaveBeenCalled();
  });

  it('keeps whole and fractional values as they are', () => {
    expect(render21(4).viewBox).toBe('0 0 29 29');
    expect(render21(2.5).viewBox).toBe('0 0 26 26');
  });
});

describe('QRCode theme names (#50)', () => {
  it('lets theme.components.GfQRCode reach this QRCode and not the core one', () => {
    const { container } = render(
      <>
        <QRCode value="test" />
        <CoreQRCode value="test" />
      </>,
      {
        components: {
          GfQRCode: {
            defaultProps: { 'data-from-theme': 'gf' },
            classNames: { root: 'gf-root' },
            styles: { root: { outline: '3px solid red' } },
            vars: () => ({ root: { '--qr-code-size': '99px' } }),
          },
        },
      }
    );

    const [ours, core] = Array.from(
      container.querySelectorAll<HTMLElement>('.mantine-QRCode-root')
    );
    expect(ours).toHaveAttribute('data-from-theme', 'gf');
    expect(ours).toHaveClass('gf-root');
    expect(ours.style.outline).toBe('3px solid red');
    expect(ours.style.getPropertyValue('--qr-code-size')).toBe('99px');

    expect(core).not.toHaveAttribute('data-from-theme');
    expect(core).not.toHaveClass('gf-root');
    expect(core.style.outline).toBe('');
  });

  it('still reads theme.components.QRCode, with GfQRCode winning on conflicts', () => {
    const { container } = render(<QRCode value="test" />, {
      components: {
        QRCode: {
          defaultProps: { 'data-shared': 'yes', 'data-who': 'core-name', quietZone: 4 },
          classNames: { root: 'shared-root' },
        },
        GfQRCode: { defaultProps: { 'data-who': 'gf-name' } },
      },
    });
    const root = container.querySelector('.mantine-QRCode-root')!;
    expect(root).toHaveAttribute('data-shared', 'yes');
    expect(root).toHaveAttribute('data-who', 'gf-name');
    expect(root).toHaveClass('shared-root');
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 29 29');
  });

  it('gives every element the GfQRCode static class too', () => {
    const { container } = render(
      <QRCode value="test" image="https://example.com/logo.png" imageExcavate={false} />
    );
    for (const selector of SELECTORS) {
      const element = container.querySelector(`.mantine-QRCode-${selector}`);
      expect(element).toHaveClass(`mantine-GfQRCode-${selector}`);
    }
  });
});

describe('QRCode statics and types (#49, #53)', () => {
  it('exposes the vars resolver', () => {
    expect(typeof QRCode.varsResolver).toBe('function');
  });

  it('types QRCodeProps and the QRCode namespace', () => {
    const props: QRCode.Props = { value: 'https://mantine.dev', size: 'lg' };
    const sameProps: QRCodeProps = props;
    const selector: QRCode.StylesNames = 'logo';
    expect(sameProps.size).toBe('lg');
    const { container } = render(
      <QRCode
        component="a"
        href="https://mantine.dev"
        value={sameProps.value}
        data-selector={selector}
      />
    );
    expect(container.querySelector('a.mantine-QRCode-root')).toHaveAttribute(
      'href',
      'https://mantine.dev'
    );
  });
});
