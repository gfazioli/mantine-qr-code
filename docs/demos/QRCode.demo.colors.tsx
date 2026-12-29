import { QRCode } from '@gfazioli/mantine-qr-code';
import { SimpleGrid } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { SimpleGrid } from '@mantine/core';
import { QRCode } from '@gfazioli/mantine-qr-code';

// A dark shade on its own tint: at least 4.5 : 1 in both color schemes
const COLORS = ['blue', 'grape', 'teal', 'red', 'violet', 'cyan'];

function Demo() {
  return (
    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing={{ base: 'sm', sm: 'lg' }}>
      {COLORS.map((color) => (
        <QRCode
          key={color}
          value="https://mantine.dev"
          size="clamp(120px, 36vw, 160px)"
          color={\`\${color}.9\`}
          background={\`\${color}.0\`}
          quietZone={2}
          radius="sm" radiusInset
        />
      ))}
    </SimpleGrid>
  );
}
`;

// A dark shade on its own tint: at least 4.5 : 1 in both color schemes
const COLORS = ['blue', 'grape', 'teal', 'red', 'violet', 'cyan'];

function Demo() {
  return (
    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing={{ base: 'sm', sm: 'lg' }}>
      {COLORS.map((color) => (
        <QRCode
          key={color}
          value="https://mantine.dev"
          size="clamp(120px, 36vw, 160px)"
          color={`${color}.9`}
          background={`${color}.0`}
          quietZone={2}
          radius="sm"
          radiusInset
        />
      ))}
    </SimpleGrid>
  );
}

export const colors: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};
