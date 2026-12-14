import { QRCode } from '@gfazioli/mantine-qr-code';
import { Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { MantineLogo } from '@mantinex/mantine-logo';
import { IconWifi } from '@tabler/icons-react';

const code = `
import { Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { MantineLogo } from '@mantinex/mantine-logo';
import { IconWifi } from '@tabler/icons-react';
import { QRCode } from '@gfazioli/mantine-qr-code';

function Demo() {
  return (
    <Group justify="center">
      <Stack align="center" gap="xs">
        <QRCode
          value="https://mantine.dev"
          size="lg"
          quietZone={2}
          errorCorrectionLevel="H"
          logo={<MantineLogo type="mark" size="100%" />}
        />
        <Text size="xs">An SVG component</Text>
      </Stack>
      <Stack align="center" gap="xs">
        <QRCode
          value="WIFI:T:WPA;S:MyNetwork;P:MyPassword;;"
          size="lg"
          quietZone={2}
          errorCorrectionLevel="H"
          logo={
            <ThemeIcon size="100%" radius="xl" color="blue.8">
              <IconWifi size="65%" />
            </ThemeIcon>
          }
        />
        <Text size="xs">A ThemeIcon</Text>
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
          errorCorrectionLevel="H"
          logo={<MantineLogo type="mark" size="100%" />}
        />
        <Text size="xs">An SVG component</Text>
      </Stack>
      <Stack align="center" gap="xs">
        <QRCode
          value="WIFI:T:WPA;S:MyNetwork;P:MyPassword;;"
          size="lg"
          quietZone={2}
          errorCorrectionLevel="H"
          logo={
            <ThemeIcon size="100%" radius="xl" color="blue.8">
              <IconWifi size="65%" />
            </ThemeIcon>
          }
        />
        <Text size="xs">A ThemeIcon</Text>
      </Stack>
    </Group>
  );
}

export const logo: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};
