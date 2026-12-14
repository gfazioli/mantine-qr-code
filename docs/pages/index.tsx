import { DocsTabs } from '../components/DocsTabs';
import { PageHeader } from '../components/PageHeader';
import { QRCodeHero } from '../components/QRCodeHero';
import { Shell } from '../components/Shell';
import { PACKAGE_DATA } from '../data';
import docgen from '../docgen.json';
import Docs from '../docs.mdx';
import { STYLES_API_DATA } from '../styles-api';

export default function HomePage() {
  return (
    <Shell>
      <PageHeader data={PACKAGE_DATA} hero={<QRCodeHero />} />
      <DocsTabs
        docgen={docgen}
        componentsProps={['QRCode']}
        componentsStyles={['QRCode']}
        componentPrefix="QRCode"
        stylesApiData={STYLES_API_DATA}
      >
        <Docs />
      </DocsTabs>
    </Shell>
  );
}
