import { StaticPage, staticPageMetadata } from 'app/components/static-page';

export const metadata = staticPageMetadata('privacy');

export default function Page() {
  return <StaticPage slug="privacy" />;
}
