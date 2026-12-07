import { getBlogPosts } from 'app/db/blog';
import { buildLlmsTxt } from 'lib/agent/llms';

export const revalidate = 3600;

export async function GET() {
  return new Response(buildLlmsTxt(getBlogPosts()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
