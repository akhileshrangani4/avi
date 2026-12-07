import { BlogPostContent } from 'app/components/blog/post/blog-post-content';
import { BlogPostHeader } from 'app/components/blog/post/blog-post-header';
import { userData } from 'lib/data';
import { staticPages, type StaticPage as Page } from 'lib/pages';
import type { Metadata } from 'next';

export function staticPageMetadata(slug: Page['slug']): Metadata {
  const page = staticPages[slug];
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/${slug}` },
    openGraph: {
      title: page.title,
      description: page.description,
      url: `${userData.site}/${slug}`,
      siteName: userData.name,
      type: 'website',
    },
  };
}

export function StaticPage({ slug }: { slug: Page['slug'] }) {
  const page = staticPages[slug];
  return (
    <section>
      <BlogPostHeader title={page.title} className="mb-8" />
      <BlogPostContent content={page.body} />
    </section>
  );
}
