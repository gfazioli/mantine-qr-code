import { QRCode } from '@gfazioli/mantine-qr-code';
import { MantineDemo } from '@mantinex/demo';
import { DEMO_IMAGE } from './demo-image';

const code = `
import { QRCode } from '@gfazioli/mantine-qr-code';

function Demo() {
  return (
    <QRCode
      {{props}}
    />
  );
}
`;

export const configurator: MantineDemo = {
  type: 'configurator',
  component: (props) => <QRCode {...props} />,
  code,
  centered: true,
  controls: [
    {
      type: 'string',
      prop: 'value',
      initialValue: 'https://mantine.dev',
      libraryValue: null,
    },
    {
      type: 'color',
      prop: 'color',
      initialValue: 'dark',
      libraryValue: 'dark',
    },
    {
      type: 'color',
      prop: 'background',
      initialValue: 'white',
      libraryValue: 'white',
    },
    {
      type: 'size',
      prop: 'size',
      initialValue: 'md',
      libraryValue: 'md',
    },
    {
      type: 'size',
      prop: 'radius',
      initialValue: 'lg',
      libraryValue: null,
    },
    {
      type: 'boolean',
      prop: 'radiusInset',
      initialValue: true,
      libraryValue: false,
    },
    {
      type: 'segmented',
      prop: 'dotStyle',
      initialValue: 'dots',
      libraryValue: 'square',
      data: [
        { value: 'square', label: 'Square' },
        { value: 'rounded', label: 'Rounded' },
        { value: 'dots', label: 'Dots' },
      ],
    },
    {
      type: 'segmented',
      prop: 'cornerStyle',
      initialValue: 'dots',
      libraryValue: 'square',
      data: [
        { value: 'square', label: 'Square' },
        { value: 'rounded', label: 'Rounded' },
        { value: 'dots', label: 'Dots' },
      ],
    },
    {
      type: 'select',
      prop: 'errorCorrectionLevel',
      initialValue: 'H',
      libraryValue: 'M',
      data: [
        { value: 'L', label: 'L (7%)' },
        { value: 'M', label: 'M (15%)' },
        { value: 'Q', label: 'Q (25%)' },
        { value: 'H', label: 'H (30%)' },
      ],
    },
    {
      type: 'number',
      prop: 'quietZone',
      initialValue: 2,
      libraryValue: 1,
      min: 0,
      max: 4,
      step: 1,
    },
    {
      type: 'string',
      prop: 'image',
      initialValue: DEMO_IMAGE,
      libraryValue: null,
    },
    {
      type: 'number',
      prop: 'imageSize',
      initialValue: 0.2,
      libraryValue: 0.2,
      min: 0.1,
      max: 0.4,
      step: 0.05,
    },
    {
      type: 'number',
      prop: 'imagePadding',
      initialValue: 1,
      libraryValue: 1,
      min: 0,
      max: 4,
      step: 1,
    },
    {
      type: 'size',
      prop: 'imageRadius',
      initialValue: 'xl',
      libraryValue: null,
    },
    {
      type: 'boolean',
      prop: 'imageExcavate',
      initialValue: true,
      libraryValue: true,
    },
  ],
};
