import { StaticPage, staticPageMetadata } from 'app/components/static-page';

export const metadata = staticPageMetadata('contact');

export default function Page() {
  return <StaticPage slug="contact" />;
}
