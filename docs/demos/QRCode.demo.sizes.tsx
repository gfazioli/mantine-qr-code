import { QRCode } from '@gfazioli/mantine-qr-code';
import { Group, Stack, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { Group, Stack, Text } from '@mantine/core';
import { QRCode } from '@gfazioli/mantine-qr-code';

const SIZES = [
  { size: 'xs', px: 80 },
  { size: 'sm', px: 120 },
  { size: 'md', px: 160 },
  { size: 'lg', px: 200 },
] as const;

function Demo() {
  return (
    <Group justify="center" align="flex-end">
      {SIZES.map(({ size, px }) => (
        <Stack key={size} align="center" gap="xs">
          <QRCode value="https://mantine.dev" size={size} quietZone={2} />
          <Text size="xs">
            {size} · {px}px
          </Text>
        </Stack>
      ))}
    </Group>
  );
}
`;

const SIZES = [
  { size: 'xs', px: 80 },
  { size: 'sm', px: 120 },
  { size: 'md', px: 160 },
  { size: 'lg', px: 200 },
] as const;

function Demo() {
  return (
    <Group justify="center" align="flex-end">
      {SIZES.map(({ size, px }) => (
        <Stack key={size} align="center" gap="xs">
          <QRCode value="https://mantine.dev" size={size} quietZone={2} />
          <Text size="xs">
            {size} · {px}px
          </Text>
        </Stack>
      ))}
    </Group>
  );
}

export const sizes: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};
