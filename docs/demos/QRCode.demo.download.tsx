import {
  getQRCodeMatrix,
  QRCode,
  useQRCodeDownload,
  type QRCodeDownloadFormat,
} from '@gfazioli/mantine-qr-code';
import { Box, Button, Code, Group, SegmentedControl, Stack, Switch, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { IconAlertTriangle, IconCheck, IconCopy, IconDownload } from '@tabler/icons-react';
import { useState } from 'react';
import { DEMO_IMAGE } from './demo-image';
import classes from './QRCode.demo.download.module.css';

const tsxCode = `
import { useState } from 'react';
import { IconAlertTriangle, IconCheck, IconCopy, IconDownload } from '@tabler/icons-react';
import { Box, Button, Code, Group, SegmentedControl, Stack, Switch, Text } from '@mantine/core';
import {
  getQRCodeMatrix,
  QRCode,
  useQRCodeDownload,
  type QRCodeDownloadFormat,
} from '@gfazioli/mantine-qr-code';
import classes from './Demo.module.css';

const VALUE = 'https://mantine.dev';
// The code's side in modules: the matrix plus the default quiet zone of 1 on each side
const SIDE = getQRCodeMatrix(VALUE, { errorCorrectionLevel: 'H' }).size + 4;

const FORMATS = [
  { value: 'svg', label: 'SVG' },
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'webp', label: 'WebP' },
];
const SIZES = ['512', '1024', '2048'].map((value) => ({ value, label: \`\${value} px\` }));

type Status = 'idle' | 'pending' | 'done' | 'error';

function useStatus() {
  const [status, setStatus] = useState<Status>('idle');
  const run = async (action: () => Promise<void>) => {
    setStatus('pending');
    try {
      await action();
      setStatus('done');
    } catch {
      setStatus('error');
    }
    setTimeout(() => setStatus('idle'), 2000);
  };
  return [status, run] as const;
}

function Demo() {
  const [format, setFormat] = useState<QRCodeDownloadFormat>('png');
  const [size, setSize] = useState('1024');
  const [transparent, setTransparent] = useState(false);
  const [downloadStatus, runDownload] = useStatus();
  const [copyStatus, runCopy] = useStatus();
  const { ref, download, copy } = useQRCodeDownload({ fileName: 'my-qr-code' });

  const px = Number(size);
  const isTransparent = transparent && format !== 'jpeg';

  return (
    <Group align="center" justify="center" gap="xl" wrap="nowrap" className={classes.root}>
      <Box className={classes.checker} bdrs="sm" display="flex">
        <QRCode
          ref={ref}
          value={VALUE}
          size="xl"
          radius="sm" radiusInset
          quietZone={2}
          errorCorrectionLevel="H"
          image="${DEMO_IMAGE}"
          background={isTransparent ? 'transparent' : 'white'}
        />
      </Box>
      <Stack gap="md" w={{ base: '100%', sm: 380 }} maw={380}>
        <SegmentedControl
          fullWidth
          aria-label="Format"
          data={FORMATS}
          value={format}
          onChange={(value) => setFormat(value as QRCodeDownloadFormat)}
        />
        <div>
          <SegmentedControl
            fullWidth
            aria-label="Size in pixels"
            data={SIZES}
            value={size}
            onChange={setSize}
          />
          <Text size="xs" c="dimmed" mt={4}>
            {(px / SIDE).toFixed(1)} px per module
          </Text>
        </div>
        <Switch
          label="Transparent background"
          description="JPEG has no transparency: the file gets a white background."
          checked={transparent}
          disabled={format === 'jpeg'}
          onChange={(event) => setTransparent(event.currentTarget.checked)}
        />
        <Code>
          my-qr-code.{format} · {px} × {px} px
        </Code>
        <Group grow gap="sm" aria-live="polite">
          <Button
            loading={downloadStatus === 'pending'}
            variant={downloadStatus === 'error' ? 'light' : 'filled'}
            color={downloadStatus === 'error' ? 'red' : undefined}
            leftSection={
              downloadStatus === 'done' ? (
                <IconCheck size={16} />
              ) : downloadStatus === 'error' ? (
                <IconAlertTriangle size={16} />
              ) : (
                <IconDownload size={16} />
              )
            }
            onClick={() => runDownload(() => download({ format, size: px }))}
          >
            {downloadStatus === 'done'
              ? 'Downloaded'
              : downloadStatus === 'error'
                ? 'Download failed'
                : 'Download'}
          </Button>
          <Button
            variant="light"
            disabled={copyStatus === 'pending'}
            color={copyStatus === 'error' ? 'red' : undefined}
            leftSection={
              copyStatus === 'done' ? (
                <IconCheck size={16} />
              ) : copyStatus === 'error' ? (
                <IconAlertTriangle size={16} />
              ) : (
                <IconCopy size={16} />
              )
            }
            onClick={() => runCopy(() => copy({ size: px }))}
          >
            {copyStatus === 'done' ? 'Copied' : copyStatus === 'error' ? 'Copy failed' : 'Copy PNG'}
          </Button>
        </Group>
      </Stack>
    </Group>
  );
}
`;

const cssCode = `
.checker {
  background: repeating-conic-gradient(
      var(--mantine-color-gray-3) 0 25%,
      var(--mantine-color-white) 0 50%
    )
    0 0 / 8px 8px;
}

.root {
  @mixin smaller-than $mantine-breakpoint-sm {
    flex-direction: column;
  }
}
`;

const VALUE = 'https://mantine.dev';
// The code's side in modules: the matrix plus the default quiet zone of 1 on each side
const SIDE = getQRCodeMatrix(VALUE, { errorCorrectionLevel: 'H' }).size + 4;

const FORMATS = [
  { value: 'svg', label: 'SVG' },
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'webp', label: 'WebP' },
];
const SIZES = ['512', '1024', '2048'].map((value) => ({ value, label: `${value} px` }));

type Status = 'idle' | 'pending' | 'done' | 'error';

function useStatus() {
  const [status, setStatus] = useState<Status>('idle');
  const run = async (action: () => Promise<void>) => {
    setStatus('pending');
    try {
      await action();
      setStatus('done');
    } catch {
      setStatus('error');
    }
    setTimeout(() => setStatus('idle'), 2000);
  };
  return [status, run] as const;
}

function Demo() {
  const [format, setFormat] = useState<QRCodeDownloadFormat>('png');
  const [size, setSize] = useState('1024');
  const [transparent, setTransparent] = useState(false);
  const [downloadStatus, runDownload] = useStatus();
  const [copyStatus, runCopy] = useStatus();
  const { ref, download, copy } = useQRCodeDownload({ fileName: 'my-qr-code' });

  const px = Number(size);
  const isTransparent = transparent && format !== 'jpeg';

  return (
    <Group align="center" justify="center" gap="xl" wrap="nowrap" className={classes.root}>
      <Box className={classes.checker} bdrs="sm" display="flex">
        <QRCode
          ref={ref}
          value={VALUE}
          size="xl"
          radius="sm"
          radiusInset
          quietZone={2}
          errorCorrectionLevel="H"
          image={DEMO_IMAGE}
          background={isTransparent ? 'transparent' : 'white'}
        />
      </Box>
      <Stack gap="md" w={{ base: '100%', sm: 380 }} maw={380}>
        <SegmentedControl
          fullWidth
          aria-label="Format"
          data={FORMATS}
          value={format}
          onChange={(value) => setFormat(value as QRCodeDownloadFormat)}
        />
        <div>
          <SegmentedControl
            fullWidth
            aria-label="Size in pixels"
            data={SIZES}
            value={size}
            onChange={setSize}
          />
          <Text size="xs" c="dimmed" mt={4}>
            {(px / SIDE).toFixed(1)} px per module
          </Text>
        </div>
        <Switch
          label="Transparent background"
          description="JPEG has no transparency: the file gets a white background."
          checked={transparent}
          disabled={format === 'jpeg'}
          onChange={(event) => setTransparent(event.currentTarget.checked)}
        />
        <Code>
          my-qr-code.{format} · {px} × {px} px
        </Code>
        <Group grow gap="sm" aria-live="polite">
          <Button
            loading={downloadStatus === 'pending'}
            variant={downloadStatus === 'error' ? 'light' : 'filled'}
            color={downloadStatus === 'error' ? 'red' : undefined}
            leftSection={
              downloadStatus === 'done' ? (
                <IconCheck size={16} />
              ) : downloadStatus === 'error' ? (
                <IconAlertTriangle size={16} />
              ) : (
                <IconDownload size={16} />
              )
            }
            onClick={() => runDownload(() => download({ format, size: px }))}
          >
            {downloadStatus === 'done'
              ? 'Downloaded'
              : downloadStatus === 'error'
                ? 'Download failed'
                : 'Download'}
          </Button>
          <Button
            variant="light"
            disabled={copyStatus === 'pending'}
            color={copyStatus === 'error' ? 'red' : undefined}
            leftSection={
              copyStatus === 'done' ? (
                <IconCheck size={16} />
              ) : copyStatus === 'error' ? (
                <IconAlertTriangle size={16} />
              ) : (
                <IconCopy size={16} />
              )
            }
            onClick={() => runCopy(() => copy({ size: px }))}
          >
            {copyStatus === 'done' ? 'Copied' : copyStatus === 'error' ? 'Copy failed' : 'Copy PNG'}
          </Button>
        </Group>
      </Stack>
    </Group>
  );
}

export const download: MantineDemo = {
  type: 'code',
  component: Demo,
  code: [
    { fileName: 'Demo.tsx', language: 'tsx', code: tsxCode },
    { fileName: 'Demo.module.css', language: 'scss', code: cssCode },
  ],
  centered: true,
  defaultExpanded: false,
};
