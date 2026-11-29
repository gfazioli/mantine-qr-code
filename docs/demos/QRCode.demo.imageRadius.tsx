import { QRCode } from '@gfazioli/mantine-qr-code';
import { Group, Stack, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { DEMO_IMAGE } from './demo-image';

const RADII = ['xs', 'md', 'lg', 'xl'] as const;

const code = `
import { Group, Stack, Text } from '@mantine/core';
import { QRCode } from '@gfazioli/mantine-qr-code';

function Demo() {
  return (
    <Group>
      {['xs', 'md', 'lg', 'xl'].map((radius) => (
        <Stack key={radius} align="center" gap="xs">
          <QRCode
            value="https://mantine.dev"
            size="lg"
            image="${DEMO_IMAGE}"
            errorCorrectionLevel="H"
            imageRadius={radius}
          />
          <Text size="xs">{radius}</Text>
        </Stack>
      ))}
    </Group>
  );
}
`;

export const imageRadius: MantineDemo = {
  type: 'code',
  component: () => (
    <Group>
      {RADII.map((radius) => (
        <Stack key={radius} align="center" gap="xs">
          <QRCode
            value="https://mantine.dev"
            size="lg"
            image={DEMO_IMAGE}
            errorCorrectionLevel="H"
            imageRadius={radius}
          />
          <Text size="xs">{radius}</Text>
        </Stack>
      ))}
    </Group>
  ),
  code,
  defaultExpanded: false,
};
