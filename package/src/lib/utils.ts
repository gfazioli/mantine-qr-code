import { getRadius, type MantineRadius } from '@mantine/core';

/**
 * Module range `[start, end)` to clear ("excavate") on both axes to make room for an image overlay.
 *
 * A QR matrix always has an odd number of modules per side and the image is centred on it,
 * so the cleared square is only centred on the image when it spans an odd number of modules.
 * Its side is the odd count nearest to the image plus `imagePadding` modules on each side,
 * which leaves the same clearance on all four sides: `imagePadding` give or take half a module.
 */
export function getExcavationBounds(
  matrixSize: number,
  imageModuleSize: number,
  imagePadding: number
): { start: number; end: number } {
  const clearedModules = 2 * Math.round((imageModuleSize + imagePadding * 2 - 1) / 2) + 1;
  const start = (matrixSize - clearedModules) / 2;
  return { start, end: start + clearedModules };
}

/** The side, in CSS pixels, of the square `imageRadius` is laid out on before it scales with the image. */
const IMAGE_RADIUS_REFERENCE_SIDE = 64;

/**
 * The `round` radius of the image's `clip-path`, in the SVG's user units.
 *
 * Inside the SVG a CSS length is a user unit, and this component's user unit is one QR module:
 * taken as is, `md` (8px) became 8 modules, more than half of a default image, so most radii
 * clipped it to a circle. So the radius is laid out on a 64px square and scaled with the image,
 * whatever size the QR renders at: `md` rounds the image as it rounds a 64px box, `xl` (32px)
 * makes a circle. A percentage is already relative to the image's own box and stays as it is.
 */
export function getImageClipRadius(
  imageRadius: MantineRadius | (string & {}) | number | undefined,
  imageModuleSize: number
): string {
  const radius = imageRadius === undefined ? undefined : getRadius(imageRadius);
  if (!radius) {
    return '0';
  }

  if (radius.includes('%')) {
    return radius;
  }

  return `calc(${radius} * ${imageModuleSize / IMAGE_RADIUS_REFERENCE_SIDE})`;
}

/**
 * The `border-radius` of the `logo` box, with the meaning `imageRadius` has for `image`: a radius
 * laid out on a 64px square and scaled with the logo, so `md` (8px) gives 12.5% of its side and
 * `xl` (32px) a circle, at any size. `tan(atan2(R, 64px))` is the unitless ratio of `R` to 64px.
 * A percentage is already relative to the logo's box and stays as it is. `undefined` without a
 * radius: the corners stay square.
 */
export function getLogoRadius(
  imageRadius: MantineRadius | (string & {}) | number | undefined
): string | undefined {
  const radius = imageRadius === undefined ? undefined : getRadius(imageRadius);
  if (!radius) {
    return undefined;
  }

  if (radius.includes('%')) {
    return radius;
  }

  return `calc(tan(atan2(${radius}, ${IMAGE_RADIUS_REFERENCE_SIDE}px)) * 100%)`;
}

/** A quiet zone the code can draw: non-negative, and the default (1) when not finite. */
export function getQuietZone(quietZone: number | undefined): number {
  return quietZone !== undefined && Number.isFinite(quietZone) ? Math.max(0, quietZone) : 1;
}

/**
 * Padding that keeps a rounded root from cutting finder corners, in CSS pixels.
 * A corner of radius `R` reaches `R × (1 − 1/√2) ≈ 0.2929 × R` into the box along the diagonal.
 * With size `S`, matrix side `M` and quiet zone `Q` (so the viewBox has `U = M + 2Q` modules),
 * the padding `p` that makes the quiet zone after padding cover that reach is
 * `p = (0.2929 × R × U − Q × S) / M`, floored at 0.
 */
export function computeRadiusInsetPx(
  radiusPx: number,
  sizePx: number,
  matrixSize: number,
  quietZone: number
): number {
  const U = matrixSize + 2 * quietZone;
  return Math.max(0, (0.2929 * radiusPx * U - quietZone * sizePx) / matrixSize);
}

/**
 * The CSS value for `--qr-code-inset` when `radiusInset` is on: same formula as
 * `computeRadiusInsetPx`, with `var(--qr-code-size)` for the rendered size.
 */
export function getRadiusInsetCss(
  radius: Parameters<typeof getRadius>[0],
  matrixSize: number,
  quietZone: number
): string {
  const resolved = getRadius(radius) ?? '0px';
  const U = matrixSize + 2 * quietZone;
  const percent = resolved.match(/^([\d.]+)%$/);
  const R = percent ? `calc(var(--qr-code-size) * ${percent[1]} / 100)` : resolved;
  return `max(0px, calc((${R} * 0.2929 * ${U} - ${quietZone} * var(--qr-code-size)) / ${matrixSize}))`;
}
