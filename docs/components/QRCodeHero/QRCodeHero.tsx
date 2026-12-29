import { QRCode } from '@gfazioli/mantine-qr-code';
import { Paper } from '@mantine/core';
import favicon from '../../assets/favicon.svg';

/**
 * The code at the top of the page: scanning it opens these docs. 258px gives the 37-module code
 * (43 units with its quiet zone) whole 6px modules; the white Paper hides the dark-scheme
 * background at its rounded corners.
 */
export function QRCodeHero() {
  return (
    <Paper shadow="md" radius="lg" withBorder bg="white" display="flex">
      <QRCode
        value="https://gfazioli.github.io/mantine-qr-code/"
        size={258}
        errorCorrectionLevel="H"
        quietZone={3}
        radius="lg"
        radiusInset
        dotStyle="dots"
        cornerStyle="dots"
        image={favicon.src}
        imageSize={0.24}
        imageRadius="xl"
      />
    </Paper>
  );
}
