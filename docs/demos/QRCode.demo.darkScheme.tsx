import { QRCode } from '@gfazioli/mantine-qr-code';
import { Group, Paper, Stack, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { Group, Paper, Stack, Text } from '@mantine/core';
import { QRCode } from '@gfazioli/mantine-qr-code';

function Demo() {
  return (
    <Paper bg="dark.7" p="xl" radius="md">
      <Group justify="center" align="flex-end" gap="xl">
        <Stack align="center" gap="xs">
          <QRCode value="https://mantine.dev" />
          <Text size="xs" c="dark.1">
            Default: 1 module
          </Text>
        </Stack>
        <Stack align="center" gap="xs">
          <QRCode value="https://mantine.dev" quietZone={4} radius="md" radiusInset />
          <Text size="xs" c="dark.1">
            {'quietZone={4}'}
          </Text>
        </Stack>
      </Group>
    </Paper>
  );
}
`;

function Demo() {
  return (
    <Paper bg="dark.7" p="xl" radius="md">
      <Group justify="center" align="flex-end" gap="xl">
        <Stack align="center" gap="xs">
          <QRCode value="https://mantine.dev" />
          <Text size="xs" c="dark.1">
            Default: 1 module
          </Text>
        </Stack>
        <Stack align="center" gap="xs">
          <QRCode value="https://mantine.dev" quietZone={4} radius="md" radiusInset />
          <Text size="xs" c="dark.1">
            {'quietZone={4}'}
          </Text>
        </Stack>
      </Group>
    </Paper>
  );
}

export const darkScheme: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};

const dimmedCode = `
import { QRCode } from '@gfazioli/mantine-qr-code';

function Demo() {
  return (
    <QRCode
      value="https://mantine.dev"
      quietZone={4}
      radius="md" radiusInset
      background="light-dark(var(--mantine-color-white), var(--mantine-color-gray-3))"
    />
  );
}
`;

function DimmedDemo() {
  return (
    <QRCode
      value="https://mantine.dev"
      quietZone={4}
      radius="md"
      radiusInset
      background="light-dark(var(--mantine-color-white), var(--mantine-color-gray-3))"
    />
  );
}

export const darkSchemeDimmed: MantineDemo = {
  type: 'code',
  component: DimmedDemo,
  code: dimmedCode,
  centered: true,
  defaultExpanded: false,
};
