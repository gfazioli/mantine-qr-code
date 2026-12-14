import { QRCode } from '@gfazioli/mantine-qr-code';
import { Group, Stack, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { DEMO_IMAGE } from './demo-image';

const code = `
import { Group, Stack, Text } from '@mantine/core';
import { QRCode } from '@gfazioli/mantine-qr-code';

function Demo() {
  return (
    <Group justify="center">
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          image="${DEMO_IMAGE}"
          errorCorrectionLevel="H"
        />
        <Text size="xs">Excavated (default)</Text>
      </Stack>
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          image="${DEMO_IMAGE}"
          errorCorrectionLevel="H"
          imageExcavate={false}
        />
        <Text size="xs">imageExcavate={'{false}'}</Text>
      </Stack>
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          image="${DEMO_IMAGE}"
          errorCorrectionLevel="H"
          imagePadding={2}
          imageRadius="xl"
        />
        <Text size="xs">imagePadding={'{2}'} + imageRadius="xl"</Text>
      </Stack>
    </Group>
  );
}
`;

function Demo() {
  return (
    <Group justify="center">
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          image={DEMO_IMAGE}
          errorCorrectionLevel="H"
        />
        <Text size="xs">Excavated (default)</Text>
      </Stack>
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          image={DEMO_IMAGE}
          errorCorrectionLevel="H"
          imageExcavate={false}
        />
        <Text size="xs">imageExcavate={'{false}'}</Text>
      </Stack>
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          image={DEMO_IMAGE}
          errorCorrectionLevel="H"
          imagePadding={2}
          imageRadius="xl"
        />
        <Text size="xs">imagePadding={'{2}'} + imageRadius="xl"</Text>
      </Stack>
    </Group>
  );
}

export const withImage: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};
