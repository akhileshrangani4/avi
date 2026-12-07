// Which paths get a Markdown representation when an agent asks for one.
//
// Everything not listed here is handed to the Markdown handler, which renders
// the page or a Markdown 404. These prefixes are real routes with no useful
// Markdown form (interactive, auth-gated, or not pages at all), so they keep
// serving their normal response whatever the Accept header says.
export const PASSTHROUGH_PREFIXES = [
  '/admin',
  '/api',
  '/guestbook',
  '/markdown',
  '/mcp',
  '/og',
  '/_next',
  '/_vercel',
] as const;

export function shouldServeMarkdown(pathname: string): boolean {
  if (
    PASSTHROUGH_PREFIXES.some(
      prefix => pathname === prefix || pathname.startsWith(prefix + '/')
    )
  ) {
    return false;
  }
  // Files (llms.txt, sitemap.xml, resume.pdf, images) already have a type.
  const last = pathname.split('/').pop() ?? '';
  return !last.includes('.');
}
