import { QRCode } from '@gfazioli/mantine-qr-code';
import { MantineDemo } from '@mantinex/demo';
import classes from './QRCode.demo.twoTone.module.css';

const tsxCode = `
import { QRCode } from '@gfazioli/mantine-qr-code';
import classes from './Demo.module.css';

function Demo() {
  return (
    <QRCode
      value="https://mantine.dev"
      size="lg"
      quietZone={2}
      color="dark.9"
      classNames={{ finderInner: classes.finderInner }}
    />
  );
}
`;

const cssCode = `
.finderInner {
  fill: var(--mantine-color-blue-8);
}
`;

function Demo() {
  return (
    <QRCode
      value="https://mantine.dev"
      size="lg"
      quietZone={2}
      color="dark.9"
      classNames={{ finderInner: classes.finderInner }}
    />
  );
}

export const twoTone: MantineDemo = {
  type: 'code',
  component: Demo,
  code: [
    { fileName: 'Demo.tsx', language: 'tsx', code: tsxCode },
    { fileName: 'Demo.module.css', language: 'scss', code: cssCode },
  ],
  centered: true,
  defaultExpanded: false,
};
