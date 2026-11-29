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
