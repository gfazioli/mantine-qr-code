import { QRCodeFactory } from '@gfazioli/mantine-qr-code';
import type { StylesApiData } from '../components/styles-api.types';

export const QRCodeStylesApi: StylesApiData<QRCodeFactory> = {
  selectors: {
    root: 'Root element (container)',
    svg: 'SVG element',
    background: 'Background rect element',
    modules: 'Combined path of all data modules',
    finderPattern: 'Group element for each finder pattern',
    finderOuter: 'Outer ring path of finder pattern',
    finderInner: 'Inner square path of finder pattern',
    image: 'Center image overlay element',
    logo: 'Center logo element, an HTML box after the SVG that holds the logo node',
  },

  vars: {
    root: {
      '--qr-code-size': 'Controls QR code width and height',
      '--qr-code-radius': 'Controls border radius of the container',
      '--qr-code-color': 'Controls foreground (module) color',
      '--qr-code-background': 'Controls background color',
    },
  },

  modifiers: [
    {
      modifier: 'data-empty',
      selector: 'root',
      condition: 'There is no code to draw: an empty value, or a value too long for a QR code',
    },
    {
      modifier: 'data-with-logo',
      selector: 'root',
      condition: 'A logo node is rendered (logo set, image not set)',
    },
  ],
};
