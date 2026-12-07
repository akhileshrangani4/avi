import { getBlogPosts } from 'app/db/blog';
import { markdownPaths, renderMarkdown } from 'lib/agent/markdown';

// Markdown twin of every page. proxy.ts rewrites here when a request's Accept
// header prefers text/markdown, so the public URL stays the same.

export const revalidate = 3600;

export function generateStaticParams() {
  return markdownPaths(getBlogPosts()).map(path => ({ path }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const { path = [] } = await params;
  const { status, body } = renderMarkdown(
    path.map(segment => decodeURIComponent(segment)),
    getBlogPosts()
  );

  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'X-Robots-Tag': 'noindex',
    },
  });
}
