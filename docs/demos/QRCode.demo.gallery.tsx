import { QRCode } from '@gfazioli/mantine-qr-code';
import { SimpleGrid, Stack, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { DEMO_IMAGE } from './demo-image';

const code = `
import { SimpleGrid, Stack, Text } from '@mantine/core';
import { QRCode } from '@gfazioli/mantine-qr-code';

const SIZE = 'clamp(120px, 36vw, 160px)';

function Look({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Stack align="center" gap="xs">
      {children}
      <Text size="xs">{label}</Text>
    </Stack>
  );
}

function Demo() {
  return (
    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing={{ base: 'sm', sm: 'lg' }}>
      <Look label="Classic">
        <QRCode value="https://mantine.dev" size={SIZE} quietZone={2} />
      </Look>
      <Look label="Rounded">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          dotStyle="rounded"
          cornerStyle="rounded"
        />
      </Look>
      <Look label="Dots">
        <QRCode value="https://mantine.dev" size={SIZE} quietZone={2} dotStyle="dots" cornerStyle="dots" />
      </Look>
      <Look label="Tinted">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          color="blue.9"
          background="blue.0"
          radius="md" radiusInset
        />
      </Look>
      <Look label="Two-tone">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          color="dark.9"
          styles={{ finderInner: { fill: 'var(--mantine-color-blue-8)' } }}
        />
      </Look>
      <Look label="Badge">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          dotStyle="dots"
          cornerStyle="dots"
          radius="xl" radiusInset
          background="gray.1"
          image="${DEMO_IMAGE}"
          imageRadius="xl"
          errorCorrectionLevel="H"
        />
      </Look>
    </SimpleGrid>
  );
}
`;

const SIZE = 'clamp(120px, 36vw, 160px)';

function Look({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Stack align="center" gap="xs">
      {children}
      <Text size="xs">{label}</Text>
    </Stack>
  );
}

function Demo() {
  return (
    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing={{ base: 'sm', sm: 'lg' }}>
      <Look label="Classic">
        <QRCode value="https://mantine.dev" size={SIZE} quietZone={2} />
      </Look>
      <Look label="Rounded">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          dotStyle="rounded"
          cornerStyle="rounded"
        />
      </Look>
      <Look label="Dots">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          dotStyle="dots"
          cornerStyle="dots"
        />
      </Look>
      <Look label="Tinted">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          color="blue.9"
          background="blue.0"
          radius="md"
          radiusInset
        />
      </Look>
      <Look label="Two-tone">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          color="dark.9"
          styles={{ finderInner: { fill: 'var(--mantine-color-blue-8)' } }}
        />
      </Look>
      <Look label="Badge">
        <QRCode
          value="https://mantine.dev"
          size={SIZE}
          quietZone={2}
          dotStyle="dots"
          cornerStyle="dots"
          radius="xl"
          radiusInset
          background="gray.1"
          image={DEMO_IMAGE}
          imageRadius="xl"
          errorCorrectionLevel="H"
        />
      </Look>
    </SimpleGrid>
  );
}

export const gallery: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};
