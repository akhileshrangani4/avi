import { StaticPage, staticPageMetadata } from 'app/components/static-page';

export const metadata = staticPageMetadata('about');

export default function Page() {
  return <StaticPage slug="about" />;
}
