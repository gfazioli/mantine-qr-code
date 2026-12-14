import { getQRCodeMatrix, QRCode } from '@gfazioli/mantine-qr-code';
import { Button, Group, Stack, Text, Textarea } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { useState } from 'react';

const code = `
import { useState } from 'react';
import { Button, Group, Stack, Text, Textarea } from '@mantine/core';
import { getQRCodeMatrix, QRCode } from '@gfazioli/mantine-qr-code';

function check(value: string) {
  if (!value) {
    return { fits: false, message: 'Type something to encode' };
  }
  try {
    const { size } = getQRCodeMatrix(value, { errorCorrectionLevel: 'H' });
    return { fits: true, message: \`\${value.length} characters, \${size} × \${size} modules\` };
  } catch (error) {
    if (error instanceof RangeError) {
      return { fits: false, message: 'Too long for a QR code at level H' };
    }
    throw error;
  }
}

function Demo() {
  const [value, setValue] = useState('https://mantine.dev');
  const { fits, message } = check(value);

  return (
    <Group justify="center" align="flex-start" gap="xl">
      <QRCode value={value} errorCorrectionLevel="H" quietZone={2} />
      <Stack w={320} maw="100%">
        <Textarea
          label="Value"
          autosize
          minRows={2}
          maxRows={5}
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
        />
        <Text size="sm" c={fits ? 'dimmed' : 'red'}>
          {message}
        </Text>
        <Group justify="space-between">
          <Button variant="light" onClick={() => setValue('x'.repeat(1300))}>
            Try 1,300 characters
          </Button>
          <Button disabled={!fits}>Save</Button>
        </Group>
      </Stack>
    </Group>
  );
}
`;

function check(value: string) {
  if (!value) {
    return { fits: false, message: 'Type something to encode' };
  }
  try {
    const { size } = getQRCodeMatrix(value, { errorCorrectionLevel: 'H' });
    return { fits: true, message: `${value.length} characters, ${size} × ${size} modules` };
  } catch (error) {
    if (error instanceof RangeError) {
      return { fits: false, message: 'Too long for a QR code at level H' };
    }
    throw error;
  }
}

function Demo() {
  const [value, setValue] = useState('https://mantine.dev');
  const { fits, message } = check(value);

  return (
    <Group justify="center" align="flex-start" gap="xl">
      <QRCode value={value} errorCorrectionLevel="H" quietZone={2} />
      <Stack w={320} maw="100%">
        <Textarea
          label="Value"
          autosize
          minRows={2}
          maxRows={5}
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
        />
        <Text size="sm" c={fits ? 'dimmed' : 'red'}>
          {message}
        </Text>
        <Group justify="space-between">
          <Button variant="light" onClick={() => setValue('x'.repeat(1300))}>
            Try 1,300 characters
          </Button>
          <Button disabled={!fits}>Save</Button>
        </Group>
      </Stack>
    </Group>
  );
}

export const encoder: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
  defaultExpanded: false,
};
