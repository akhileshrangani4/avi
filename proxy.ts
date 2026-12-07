import { wantsMarkdown } from 'lib/agent/accept';
import { shouldServeMarkdown } from 'lib/agent/routes';
import { NextResponse, type NextRequest } from 'next/server';

// Markdown content negotiation (https://acceptmarkdown.com). Same URL, two
// representations: browsers get HTML, agents that ask for text/markdown get
// the Markdown twin from app/markdown/[[...path]]/route.ts. Both carry
// `Vary: Accept` so no cache hands one audience the other's bytes.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!shouldServeMarkdown(pathname)) return NextResponse.next();

  if (wantsMarkdown(request.headers.get('accept'))) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === '/' ? '/markdown' : `/markdown${pathname}`;
    return NextResponse.rewrite(url, { headers: { Vary: 'Accept' } });
  }

  // next.config `headers` can't do this: Next overwrites Vary on prerendered
  // pages, but keeps headers set here.
  return NextResponse.next({ headers: { Vary: 'Accept' } });
}

export const config = {
  // Pages only: skip Next internals, API routes, and anything with a file
  // extension (llms.txt, sitemap.xml, images, resume.pdf).
  matcher: ['/((?!_next/|_vercel/|api/|.*\\..*).*)'],
};
