import { wantsMarkdown } from 'lib/agent/accept';
import { shouldServeMarkdown } from 'lib/agent/routes';
import { NextResponse, type NextRequest } from 'next/server';

// Markdown content negotiation (https://acceptmarkdown.com). Same URL, two
// representations: browsers get HTML, agents that ask for text/markdown get
// the Markdown twin from app/markdown/[[...path]]/route.ts (Vary: Accept).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    !shouldServeMarkdown(pathname) ||
    !wantsMarkdown(request.headers.get('accept'))
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === '/' ? '/markdown' : `/markdown${pathname}`;
  return NextResponse.rewrite(url);
}

// Only requests whose Accept mentions text/markdown reach the proxy, so
// browser traffic never pays for it. Vary: Accept can't be added to the HTML
// variant here anyway: Next and Vercel both rebuild Vary for app pages. The
// proxy runs before Vercel's cache, so the two variants never share an entry.
export const config = {
  matcher: [
    {
      source: '/((?!_next/|_vercel/|api/|.*\\..*).*)',
      has: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }],
    },
  ],
};
