import { useCallback, useRef } from 'react';

export type QRCodeDownloadFormat = 'svg' | 'png' | 'jpeg' | 'webp';

export interface UseQRCodeDownloadOptions {
  /** Default download format */
  format?: QRCodeDownloadFormat;
  /** Default file name (without extension) */
  fileName?: string;
  /** Pixels per module for PNG, JPEG and WebP, 4 by default. Ignored when `size` is set */
  scale?: number;
  /** Side of the output in pixels: the canvas of PNG, JPEG and WebP, the `width` and `height` of an SVG. Ignored unless it is a positive finite number */
  size?: number;
}

export interface UseQRCodeDownloadReturn {
  /** Ref to attach to the QRCode component's root element */
  ref: React.RefObject<HTMLDivElement | null>;
  /** Download the QR code. Resolves once the file is handed to the browser, rejects when it cannot be produced */
  download: (options?: {
    format?: string;
    fileName?: string;
    scale?: number;
    size?: number;
  }) => Promise<void>;
  /** Get data URL of the QR code */
  getDataUrl: (options?: { format?: string; scale?: number; size?: number }) => Promise<string>;
  /** Copy the QR code to the clipboard as a PNG. Rejects when the Clipboard API is missing (outside a secure context, or in an older browser) or the write is denied */
  copy: (options?: { scale?: number; size?: number }) => Promise<void>;
}

/** How large a raster export is: a side in pixels, or pixels per module. */
export type ExportResolution = { size: number } | { scale: number };

const DEFAULT_SCALE = 4;

function isPositiveFinite(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * The resolution of an export: the call's `size`, the call's `scale`, the hook's `size`, the
 * hook's `scale`, then the default. A `size` counts only when it is a positive finite number.
 */
export function resolveExportResolution(
  call: { size?: number; scale?: number } | undefined,
  hook: { size?: number; scale?: number }
): ExportResolution {
  if (isPositiveFinite(call?.size)) {
    return { size: call.size };
  }
  if (call?.scale !== undefined) {
    return { scale: call.scale };
  }
  if (isPositiveFinite(hook.size)) {
    return { size: hook.size };
  }
  return { scale: hook.scale ?? DEFAULT_SCALE };
}

/** The canvas side, in pixels, of a raster export of a code whose viewBox side is `viewBoxSide`. */
export function getRasterSide(viewBoxSide: number, resolution: ExportResolution): number {
  return 'size' in resolution
    ? Math.max(1, Math.round(resolution.size))
    : viewBoxSide * resolution.scale;
}

function getSvgElement(containerRef: React.RefObject<HTMLDivElement | null>): SVGSVGElement | null {
  return containerRef.current?.querySelector('svg') ?? null;
}

// Reads the attribute rather than `viewBox.baseVal`, which jsdom does not implement.
function getViewBoxSide(svgElement: SVGSVGElement): number {
  const width = Number(
    svgElement
      .getAttribute('viewBox')
      ?.trim()
      .split(/[\s,]+/)[2]
  );
  return width || svgElement.clientWidth;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function fetchAsDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return blobToDataUrl(await response.blob());
}

function getMimeType(format: string): string {
  return format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
}

/**
 * Prepare the overlay image of a cloned SVG for export.
 *
 * A browser renders an SVG loaded as an image (which is how raster formats are produced, and
 * how a data URL is usually displayed) without fetching any external resource, so an image
 * referenced by URL would come out as a broken-image icon. It is fetched and embedded as a
 * data URL instead, which needs the image server to allow cross-origin requests (CORS). When
 * it cannot be embedded, a raster export leaves the image out, and an SVG export keeps the URL,
 * which still loads when the file is opened on its own.
 *
 * The clip path is copied from the rendered element, resolved: the attribute holds Mantine
 * radius variables that mean nothing outside the page.
 */
async function prepareImage(
  svgElement: SVGSVGElement,
  clone: SVGSVGElement,
  format: string
): Promise<void> {
  const rendered = svgElement.querySelector('image');
  const image = clone.querySelector('image');
  if (!rendered || !image) {
    return;
  }

  const clipPath = getComputedStyle(rendered).clipPath;
  if (clipPath && clipPath !== 'none') {
    image.setAttribute('clip-path', clipPath);
  }

  const href = image.getAttribute('href');
  if (!href || href.startsWith('data:')) {
    return;
  }
  try {
    image.setAttribute('href', await fetchAsDataUrl(href));
  } catch (error) {
    // The only signal that the export is missing the image, so say why.
    // eslint-disable-next-line no-console
    console.warn(
      `[QRCode] Could not embed the image "${href}" in the export (the server must allow CORS):`,
      error
    );
    if (format !== 'svg') {
      image.remove();
    }
  }
}

/** `rgb(r, g, b)`, `rgba(r, g, b, a)` and `rgb(r g b / a)`, as `getComputedStyle` writes colors. */
const RGB_REGEX =
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/;

function toNumber(value: string, fallback: number): number {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Write a computed paint (`fill` or `stroke`) as attributes SVG 1.1 readers understand: an opaque
 * color as `rgb()`, a color with alpha as `rgb()` plus `*-opacity`, a fully transparent one as
 * `none`. A `url(#…)` reference, `none` and any other color syntax pass as they are.
 */
function setPaint(target: Element, property: 'fill' | 'stroke', paint: string, opacity: string) {
  const match = paint.match(RGB_REGEX);
  if (!match) {
    target.setAttribute(property, paint);
    return;
  }

  const [, r, g, b, alphaValue, percent] = match;
  const alpha = alphaValue === undefined ? 1 : toNumber(alphaValue, 1) / (percent ? 100 : 1);
  const paintOpacity = alpha * toNumber(opacity, 1);
  if (paintOpacity <= 0) {
    target.setAttribute(property, 'none');
    return;
  }

  target.setAttribute(property, `rgb(${r}, ${g}, ${b})`);
  if (paintOpacity < 1) {
    target.setAttribute(`${property}-opacity`, String(Math.round(paintOpacity * 1000) / 1000));
  }
}

/** Stroke details copied when they differ from the SVG initial value. */
const STROKE_DETAILS = [
  ['strokeWidth', 'stroke-width', '1px'],
  ['strokeLinecap', 'stroke-linecap', 'butt'],
  ['strokeLinejoin', 'stroke-linejoin', 'miter'],
  ['strokeDasharray', 'stroke-dasharray', 'none'],
] as const;

/**
 * Copy what the browser renders onto the clone: the file has no stylesheet, so what the CSS
 * module, `classNames` or `styles` set (theme variables included) would otherwise be lost. Paint
 * becomes presentation attributes, a CSS filter the only `style` left, and a hidden element is
 * reported so the caller drops it. Hashed classes and inline styles mean nothing outside the page.
 * Returns whether the browser computed a fill for a shape, and whether the element is hidden.
 */
function inlineComputedStyle(
  source: Element,
  target: Element
): { painted: boolean; hidden: boolean } {
  const computed = getComputedStyle(source);
  const tag = source.tagName.toLowerCase();
  target.removeAttribute('class');
  target.removeAttribute('style');

  if (computed.display === 'none') {
    return { painted: true, hidden: true };
  }
  // `visibility` is inherited: written only where an element differs from its parent, so a code
  // hidden as a whole (its root or a wrapper) still exports visible.
  const parent = source instanceof SVGSVGElement ? null : source.parentElement;
  if (
    parent &&
    computed.visibility &&
    computed.visibility !== getComputedStyle(parent).visibility
  ) {
    target.setAttribute('visibility', computed.visibility);
  }
  if (computed.opacity && computed.opacity !== '1') {
    target.setAttribute('opacity', computed.opacity);
  }
  if (computed.filter && computed.filter !== 'none') {
    target.setAttribute('style', `filter: ${computed.filter}`);
  }

  if (tag !== 'rect' && tag !== 'path') {
    return { painted: true, hidden: false };
  }
  if (!computed.fill) {
    return { painted: false, hidden: false };
  }
  setPaint(target, 'fill', computed.fill, computed.fillOpacity);

  if (computed.stroke && computed.stroke !== 'none') {
    setPaint(target, 'stroke', computed.stroke, computed.strokeOpacity);
    for (const [property, attribute, initial] of STROKE_DETAILS) {
      const value = computed[property];
      if (value && value !== initial) {
        target.setAttribute(attribute, value);
      }
    }
  }
  return { painted: true, hidden: false };
}

async function serializeSvg(
  svgElement: SVGSVGElement,
  format: string,
  size?: number
): Promise<string> {
  const serializer = new XMLSerializer();
  const clone = svgElement.cloneNode(true) as SVGSVGElement;

  // Ensure proper namespace
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }

  // Pair every rendered element with its copy, before the clone changes.
  const sources = [svgElement, ...Array.from(svgElement.querySelectorAll('*'))];
  const targets = [clone, ...Array.from(clone.querySelectorAll('*'))];
  let computedAll = true;
  sources.forEach((source, index) => {
    const { painted, hidden } = inlineComputedStyle(source, targets[index]);
    computedAll = painted && computedAll;
    if (hidden && index > 0) {
      targets[index].remove();
    }
  });

  if (!computedAll) {
    // No computed fill (a detached node, or a DOM without CSS): fall back to the code's colors.
    const computedStyle = getComputedStyle(svgElement);
    const bgColor = computedStyle.getPropertyValue('--qr-code-background').trim() || '#ffffff';
    const fgColor = computedStyle.getPropertyValue('--qr-code-color').trim() || '#000000';
    clone.querySelector('rect')?.setAttribute('fill', bgColor);
    clone.querySelectorAll('path').forEach((path) => path.setAttribute('fill', fgColor));
  }

  if (size !== undefined) {
    clone.setAttribute('width', String(size));
    clone.setAttribute('height', String(size));
  }

  await prepareImage(svgElement, clone, format);

  return serializer.serializeToString(clone);
}

function svgToBlob(svgString: string): Blob {
  return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
}

async function svgToCanvas(
  svgElement: SVGSVGElement,
  resolution: ExportResolution,
  format: string
): Promise<HTMLCanvasElement> {
  const side = getRasterSide(getViewBoxSide(svgElement), resolution);
  // An intrinsic size lets every engine draw the SVG image, Firefox included.
  const svgString = await serializeSvg(svgElement, format, side);
  const svgBlob = svgToBlob(svgString);
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = side;
      canvas.height = side;
      const ctx = canvas.getContext('2d')!;
      // JPEG has no alpha channel, so give it a white backdrop; PNG and WebP keep
      // a transparent background transparent.
      if (format === 'jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, side, side);
      }
      ctx.drawImage(img, 0, 0, side, side);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG as image'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Could not encode the QR code as ${mimeType}`));
        }
      },
      mimeType,
      1.0
    );
  });
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function svgSize(resolution: ExportResolution): number | undefined {
  return 'size' in resolution ? resolution.size : undefined;
}

export function useQRCodeDownload(options: UseQRCodeDownloadOptions = {}): UseQRCodeDownloadReturn {
  const {
    format: defaultFormat = 'png',
    fileName: defaultFileName = 'qrcode',
    scale: defaultScale = DEFAULT_SCALE,
    size: defaultSize,
  } = options;

  const ref = useRef<HTMLDivElement>(null);

  const requireSvg = useCallback((): SVGSVGElement => {
    const svgElement = getSvgElement(ref);
    if (!svgElement) {
      throw new Error('QRCode SVG element not found');
    }
    return svgElement;
  }, []);

  const getDataUrl = useCallback(
    async (opts?: { format?: string; scale?: number; size?: number }): Promise<string> => {
      const svgElement = requireSvg();
      const format = opts?.format ?? defaultFormat;
      const resolution = resolveExportResolution(opts, { size: defaultSize, scale: defaultScale });

      if (format === 'svg') {
        const svgString = await serializeSvg(svgElement, format, svgSize(resolution));
        return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
      }

      const canvas = await svgToCanvas(svgElement, resolution, format);
      return canvas.toDataURL(getMimeType(format), 1.0);
    },
    [requireSvg, defaultFormat, defaultScale, defaultSize]
  );

  const download = useCallback(
    async (opts?: {
      format?: string;
      fileName?: string;
      scale?: number;
      size?: number;
    }): Promise<void> => {
      const svgElement = requireSvg();
      const format = opts?.format ?? defaultFormat;
      const fileName = opts?.fileName ?? defaultFileName;
      const resolution = resolveExportResolution(opts, { size: defaultSize, scale: defaultScale });
      const fullFileName = `${fileName}.${format}`;

      if (format === 'svg') {
        const svgString = await serializeSvg(svgElement, format, svgSize(resolution));
        triggerDownload(svgToBlob(svgString), fullFileName);
        return;
      }

      const canvas = await svgToCanvas(svgElement, resolution, format);
      triggerDownload(await canvasToBlob(canvas, getMimeType(format)), fullFileName);
    },
    [requireSvg, defaultFormat, defaultFileName, defaultScale, defaultSize]
  );

  const copy = useCallback(
    // Async, so a throw becomes a rejection; it awaits nothing before the write, so the write
    // still happens in the click's task.
    async (opts?: { scale?: number; size?: number }): Promise<void> => {
      const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
      if (typeof clipboard?.write !== 'function' || typeof ClipboardItem === 'undefined') {
        throw new Error(
          'The Clipboard API is not available: it needs a secure context (HTTPS) and a browser that supports ClipboardItem'
        );
      }
      const svgElement = requireSvg();
      const resolution = resolveExportResolution(opts, { size: defaultSize, scale: defaultScale });
      const png = svgToCanvas(svgElement, resolution, 'png').then((canvas) =>
        canvasToBlob(canvas, 'image/png')
      );
      // The write can fail before the PNG settles; its own rejection is the one reported.
      png.catch(() => {});
      // Write synchronously, with the PNG as a promise, so Safari keeps the user gesture
      // while the image is encoded.
      return clipboard.write([new ClipboardItem({ 'image/png': png })]);
    },
    [requireSvg, defaultScale, defaultSize]
  );

  return { ref, download, getDataUrl, copy };
}
