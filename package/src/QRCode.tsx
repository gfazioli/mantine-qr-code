import {
  Box,
  createVarsResolver,
  getRadius,
  getSize,
  getEnv,
  getThemeColor,
  polymorphicFactory,
  useProps,
  useStyles,
  type BoxProps,
  type ElementProps,
  type MantineColor,
  type MantineRadius,
  type MantineSize,
  type PolymorphicFactory,
  type StylesApiProps,
} from '@mantine/core';
import React, { useMemo } from 'react';
import { dotPath, type DotStyle } from './lib/dot-shapes';
import { finderPatternPaths, type CornerStyle } from './lib/finder-shapes';
import { generateQRMatrix, isFinderPattern } from './lib/qr-encoder';
import {
  getExcavationBounds,
  getImageClipRadius,
  getLogoRadius,
  getQuietZone,
  getRadiusInsetCss,
} from './lib/utils';
import classes from './QRCode.module.css';

export type QRCodeErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';
export type QRCodeDotStyle = DotStyle;
export type QRCodeCornerStyle = CornerStyle;
export type QRCodeStylesNames =
  | 'root'
  | 'svg'
  | 'background'
  | 'modules'
  | 'finderPattern'
  | 'finderOuter'
  | 'finderInner'
  | 'image'
  | 'logo';

export interface QRCodeCssVariables {
  root: '--qr-code-size' | '--qr-code-radius' | '--qr-code-color' | '--qr-code-background';
}

export interface QRCodeBaseProps {
  /** Data to encode in the QR code (URL, text, etc.) */
  value: string;

  /** QR code size */
  size?: MantineSize | (string & {}) | number;

  /** Border radius of the outer container */
  radius?: MantineRadius | (string & {}) | number;

  /** Module (foreground) color from Mantine theme */
  color?: MantineColor;

  /** Background color from Mantine theme, or 'transparent' */
  background?: MantineColor | 'transparent';

  /** Error correction level: L (7%), M (15%), Q (25%), H (30%) */
  errorCorrectionLevel?: QRCodeErrorCorrectionLevel;

  /** Quiet zone around the code, a non-negative number of modules. The QR specification asks for 4; the default, 1, relies on a light page around the code */
  quietZone?: number;

  /** Data module style */
  dotStyle?: QRCodeDotStyle;

  /** Finder pattern (corner) style */
  cornerStyle?: QRCodeCornerStyle;

  /** URL of an image/logo to overlay at center, drawn inside the SVG and included in exports */
  image?: string;

  /** Any React node (an icon, an Avatar, an inline SVG) drawn at center over the cleared area; ignored when `image` is set, and not included in exports */
  logo?: React.ReactNode;

  /** Image or logo side as a fraction of the QR code side, quiet zone excluded (0-1) */
  imageSize?: number;

  /** Border radius of the center image or logo, as on a 64px square, scaled with it; a percentage is of its side */
  imageRadius?: MantineRadius | (string & {}) | number;

  /** Clearance around the image or logo in modules, within half a module so the cleared area stays centred */
  imagePadding?: number;

  /** Remove QR modules behind the image or logo */
  imageExcavate?: boolean;

  /** Shrink the code inside a rounded box just enough that `radius` never cuts finder corners. The box keeps its size. Off by default */
  radiusInset?: boolean;
}

export interface QRCodeProps
  extends QRCodeBaseProps, BoxProps, StylesApiProps<QRCodeFactory>, ElementProps<'div', 'color'> {}

export type QRCodeFactory = PolymorphicFactory<{
  props: QRCodeProps;
  defaultComponent: 'div';
  defaultRef: HTMLDivElement;
  stylesNames: QRCodeStylesNames;
  vars: QRCodeCssVariables;
}>;

const defaultProps: Partial<QRCodeBaseProps> = {
  size: 'md',
  color: 'dark',
  background: 'white',
  errorCorrectionLevel: 'M',
  quietZone: 1,
  dotStyle: 'square',
  cornerStyle: 'square',
  imageSize: 0.2,
  imagePadding: 1,
  imageExcavate: true,
  radiusInset: false,
};

const varsResolver = createVarsResolver<QRCodeFactory>((theme, props) => {
  const { size, radius, color, background } = props;

  return {
    root: {
      '--qr-code-size': getSize(size, 'qr-code-size'),
      '--qr-code-radius': radius !== undefined ? getRadius(radius) : undefined,
      '--qr-code-color': color ? getThemeColor(color, theme) : undefined,
      '--qr-code-background':
        background === 'transparent'
          ? 'transparent'
          : background
            ? getThemeColor(background, theme)
            : undefined,
    },
  };
});

// `true`, `false`, `null`, `''` and `[]` render nothing, so they are no logo.
function hasNode(node: React.ReactNode): boolean {
  return React.Children.toArray(node).some((child) => child !== '');
}

export const QRCode = polymorphicFactory<QRCodeFactory>((_props) => {
  // Two theme names: `QRCode`, shared with Mantine's core QRCode, then `GfQRCode`, which reaches
  // this component alone and wins on conflicts. Chained calls, because `useProps` accepts an
  // array of names only since @mantine/core 9.2.0.
  const props = useProps(
    'GfQRCode',
    useProps('QRCode', defaultProps, {} as QRCodeProps),
    _props
  ) as QRCodeProps;
  const {
    classNames,
    className,
    style,
    styles,
    unstyled,
    vars,
    attributes,
    mod,
    value,
    size,
    radius,
    color,
    background,
    errorCorrectionLevel,
    quietZone,
    dotStyle,
    cornerStyle,
    image,
    logo,
    imageSize,
    imageRadius,
    imagePadding,
    imageExcavate,
    radiusInset,
    ...others
  } = props;

  const getStyles = useStyles<QRCodeFactory>({
    name: ['QRCode', 'GfQRCode'],
    classes,
    props,
    className,
    style,
    classNames,
    styles,
    unstyled,
    attributes,
    vars,
    varsResolver,
  });

  const qrData = useMemo(() => {
    if (!value) {
      return null;
    }
    try {
      return generateQRMatrix(value, errorCorrectionLevel);
    } catch (error) {
      // A value too long for a version 40 code is expected and renders an empty code; anything
      // else is a bug worth seeing, while the render still falls back to an empty code.
      if (!(error instanceof RangeError) && getEnv() !== 'production') {
        // eslint-disable-next-line no-console
        console.error('[QRCode] Could not encode the value, rendering an empty code:', error);
      }
      return null;
    }
  }, [value, errorCorrectionLevel]);

  // `image` wins over `logo`: the logo is an HTML node over the SVG, the image is part of it.
  const withLogo = !image && hasNode(logo);

  const svgContent = useMemo(() => {
    if (!qrData) {
      return null;
    }

    const { modules, size: matrixSize } = qrData;
    const qz = getQuietZone(quietZone);
    const totalModules = matrixSize + qz * 2;
    const cellSize = 1;
    const viewBoxSize = totalModules * cellSize;

    // Image side in modules, shared by the excavated area and the image so both stay centred
    const imageModules = matrixSize * imageSize!;
    const excavation =
      (image || withLogo) && imageExcavate
        ? getExcavationBounds(matrixSize, imageModules, imagePadding!)
        : null;
    const isExcavated = (index: number) =>
      excavation !== null && index >= excavation.start && index < excavation.end;

    // Build data modules path (excluding finder patterns and excavated area)
    let modulesPath = '';
    for (let row = 0; row < matrixSize; row++) {
      for (let col = 0; col < matrixSize; col++) {
        if (!modules[row][col]) {
          continue;
        }
        if (isFinderPattern(row, col, matrixSize)) {
          continue;
        }
        if (isExcavated(row) && isExcavated(col)) {
          continue;
        }
        const x = (col + qz) * cellSize;
        const y = (row + qz) * cellSize;
        modulesPath += dotPath(x, y, cellSize, dotStyle!);
      }
    }

    // Finder patterns at three corners
    const finderPositions = [
      { key: 'top-left', row: 0, col: 0 },
      { key: 'top-right', row: 0, col: matrixSize - 7 },
      { key: 'bottom-left', row: matrixSize - 7, col: 0 },
    ];

    const finders = finderPositions.map((pos) => {
      const fx = (pos.col + qz) * cellSize;
      const fy = (pos.row + qz) * cellSize;
      return { key: pos.key, ...finderPatternPaths(fx, fy, cellSize, cornerStyle!) };
    });

    // Image overlay
    let imageElement = null;
    if (image) {
      const imgPixelSize = imageModules * cellSize;
      const imgX = (viewBoxSize - imgPixelSize) / 2;
      const imgY = (viewBoxSize - imgPixelSize) / 2;
      imageElement = {
        x: imgX,
        y: imgY,
        size: imgPixelSize,
        radius: getImageClipRadius(imageRadius, imageModules),
      };
    }

    return {
      viewBoxSize,
      modulesPath,
      finders,
      imageElement,
      logoFraction: imageModules / viewBoxSize,
    };
  }, [
    qrData,
    quietZone,
    dotStyle,
    cornerStyle,
    image,
    withLogo,
    imageSize,
    imageExcavate,
    imagePadding,
    imageRadius,
  ]);

  const showLogo = withLogo && !!svgContent;
  const qz = getQuietZone(quietZone);
  const radiusInsetActive = Boolean(radiusInset && radius !== undefined && svgContent && qrData);
  const radiusInsetStyle = radiusInsetActive
    ? ({
        '--qr-code-inset': getRadiusInsetCss(radius!, qrData!.size, qz),
      } as React.CSSProperties)
    : undefined;

  return (
    <Box
      {...getStyles('root', { style: radiusInsetStyle })}
      {...others}
      mod={[{ empty: !svgContent, 'with-logo': showLogo, 'radius-inset': radiusInsetActive }, mod]}
    >
      {/* `attributes.svg` comes after the fixed attributes, so it can also set `aria-hidden` or
          override `role` and `aria-label`. The empty code keeps its role and name. */}
      <svg
        viewBox={svgContent ? `0 0 ${svgContent.viewBoxSize} ${svgContent.viewBoxSize}` : undefined}
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={value ? `QR Code: ${value}` : 'QR Code'}
        {...getStyles('svg')}
      >
        {svgContent && (
          <>
            <rect
              {...getStyles('background')}
              x="0"
              y="0"
              width={svgContent.viewBoxSize}
              height={svgContent.viewBoxSize}
            />
            {svgContent.modulesPath && (
              <path {...getStyles('modules')} d={svgContent.modulesPath} fillRule="nonzero" />
            )}
            {svgContent.finders.map((finder) => (
              <g key={finder.key} {...getStyles('finderPattern')}>
                <path {...getStyles('finderOuter')} d={finder.outer} fillRule="evenodd" />
                <path {...getStyles('finderInner')} d={finder.inner} />
              </g>
            ))}
            {svgContent.imageElement && (
              <image
                {...getStyles('image')}
                href={image}
                x={svgContent.imageElement.x}
                y={svgContent.imageElement.y}
                width={svgContent.imageElement.size}
                height={svgContent.imageElement.size}
                clipPath={`inset(0 round ${svgContent.imageElement.radius})`}
                preserveAspectRatio="xMidYMid slice"
              />
            )}
          </>
        )}
      </svg>
      {showLogo && (
        <div
          {...getStyles('logo', {
            style: {
              '--qr-code-logo-fraction': svgContent.logoFraction,
              '--qr-code-logo-radius': getLogoRadius(imageRadius),
            } as React.CSSProperties,
          })}
        >
          {logo}
        </div>
      )}
    </Box>
  );
});

QRCode.classes = classes;
QRCode.varsResolver = varsResolver;
QRCode.displayName = 'QRCode';

export namespace QRCode {
  export type Props = QRCodeProps;
  export type StylesNames = QRCodeStylesNames;
  export type Factory = QRCodeFactory;
  export type CssVariables = QRCodeCssVariables;
}
