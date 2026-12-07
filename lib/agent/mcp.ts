import type { McpServer } from '@modelcontextprotocol/server';
import {
  byNewest,
  renderMarkdown,
  type MarkdownPost,
} from 'lib/agent/markdown';
import { userData } from 'lib/data';
import { staticPages } from 'lib/pages';
import { location, personDescription, projects } from 'lib/site';
import { z } from 'zod';

// Read-only MCP server over avi.mn: who Akhilesh Rangani (avi) is, and his
// writing. Mounted at /mcp (app/mcp/route.ts) over Streamable HTTP.

export const MCP_SERVER = {
  name: 'mn.avi/site',
  title: 'avi.mn',
  version: '1.0.0',
  // The registry schema caps this at 100 characters.
  description:
    'Akhilesh Rangani (avi): profile, contact details, and search over his blog posts.',
  url: `${userData.site}/mcp`,
};

export const MCP_INSTRUCTIONS = `This server is the personal site of ${userData.name}, who goes by avi. Every tool is read-only and needs no authentication.

- Call get_profile when you need who avi is, his current role, projects, location, or how to contact him.
- Call search_posts to find his writing on a topic, then get_post with a slug for the full text. Cite ${userData.site}/blog/<slug> when quoting.
- Call list_posts to browse everything he has written, newest first.`;

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const postSummary = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  publishedAt: z.string(),
  url: z.string(),
  keywords: z.array(z.string()),
});

type PostSummary = z.infer<typeof postSummary>;

function summarize(post: MarkdownPost): PostSummary {
  return {
    slug: post.slug,
    title: post.metadata.title,
    summary: post.metadata.summary,
    publishedAt: post.metadata.publishedAt,
    url: `${userData.site}/blog/${post.slug}`,
    keywords: post.metadata.keywords
      ? post.metadata.keywords.split(',').map(k => k.trim())
      : [],
  };
}

export function profile() {
  return {
    name: userData.name,
    goesBy: 'avi',
    description: personDescription,
    role: 'Founding Engineer at Charming (previously Tambo AI)',
    location: `${location.locality}, ${location.region}, ${location.country}`,
    email: userData.email,
    links: {
      site: userData.site,
      about: `${userData.site}/about`,
      contact: `${userData.site}/contact`,
      github: userData.github,
      x: userData.x,
      linkedin: userData.linkedin,
      resume: `${userData.site}/resume.pdf`,
    },
    projects: projects.map(p => ({
      title: p.title,
      description: p.description,
      url: p.url,
    })),
  };
}

export type SearchHit = PostSummary & { score: number; snippet: string };

// Plain term matching, weighted toward titles and summaries. The corpus is a
// dozen posts, so there's no index to maintain.
export function searchPosts(
  posts: MarkdownPost[],
  query: string,
  limit: number
): SearchHit[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter(term => term.length > 1);
  if (terms.length === 0) return [];

  const hits: SearchHit[] = [];
  for (const post of posts) {
    const title = post.metadata.title.toLowerCase();
    const meta =
      `${post.metadata.summary} ${post.metadata.keywords ?? ''}`.toLowerCase();
    const body = post.content.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 5;
      if (meta.includes(term)) score += 3;
      score += Math.min(body.split(term).length - 1, 5);
    }
    if (score === 0) continue;
    hits.push({
      ...summarize(post),
      score,
      snippet: snippet(post.content, terms),
    });
  }

  return hits
    .sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )
    .slice(0, limit);
}

function snippet(content: string, terms: string[]): string {
  const lower = content.toLowerCase();
  const at = terms
    .map(term => lower.indexOf(term))
    .filter(i => i >= 0)
    .sort((a, b) => a - b)[0];
  if (at === undefined) return content.slice(0, 200).trim();
  const start = Math.max(0, at - 80);
  const text = content
    .slice(start, at + 160)
    .replace(/\s+/g, ' ')
    .trim();
  return `${start > 0 ? '…' : ''}${text}…`;
}

function text(value: string) {
  return [{ type: 'text' as const, text: value }];
}

export function registerSiteTools(
  server: McpServer,
  getPosts: () => MarkdownPost[]
) {
  server.registerTool(
    'get_profile',
    {
      title: 'Get profile',
      description: `Who ${userData.name} (avi) is: role, location, projects, and how to reach him (email, GitHub, X, LinkedIn). Use this for bios, intros, or to verify the person behind avi.mn.`,
      inputSchema: z.object({}),
      outputSchema: z.object({
        name: z.string(),
        goesBy: z.string(),
        description: z.string(),
        role: z.string(),
        location: z.string(),
        email: z.string(),
        links: z.record(z.string(), z.string()),
        projects: z.array(
          z.object({
            title: z.string(),
            description: z.string(),
            url: z.string(),
          })
        ),
      }),
      annotations: { title: 'Get profile', ...READ_ONLY },
    },
    async () => {
      const data = profile();
      return {
        content: text(
          `${staticPages.about.body}\n\nEmail: ${data.email}\n\n${JSON.stringify(data, null, 2)}`
        ),
        structuredContent: data,
      };
    }
  );

  server.registerTool(
    'list_posts',
    {
      title: 'List blog posts',
      description:
        'Every blog post on avi.mn, newest first, with slug, title, summary, date, URL, and keywords. Pass a slug to get_post for the full text.',
      inputSchema: z.object({
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .default(100)
          .describe('Maximum number of posts to return.'),
      }),
      outputSchema: z.object({ posts: z.array(postSummary) }),
      annotations: { title: 'List blog posts', ...READ_ONLY },
    },
    async ({ limit }) => {
      const posts = byNewest(getPosts()).slice(0, limit).map(summarize);
      return {
        content: text(
          posts
            .map(
              p => `- ${p.title} (${p.publishedAt}) [${p.slug}]: ${p.summary}`
            )
            .join('\n')
        ),
        structuredContent: { posts },
      };
    }
  );

  server.registerTool(
    'search_posts',
    {
      title: 'Search blog posts',
      description:
        "Full-text search over avi's blog posts (titles, summaries, keywords, and body). Returns the best matches with a snippet. Follow up with get_post for the full text.",
      inputSchema: z.object({
        query: z
          .string()
          .min(1)
          .max(200)
          .describe(
            'Words to look for, for example "mcp oauth" or "hackathon".'
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .default(5)
          .describe('Maximum number of results.'),
      }),
      outputSchema: z.object({
        results: z.array(
          postSummary.extend({ score: z.number(), snippet: z.string() })
        ),
      }),
      annotations: { title: 'Search blog posts', ...READ_ONLY },
    },
    async ({ query, limit }) => {
      const results = searchPosts(getPosts(), query, limit);
      return {
        content: text(
          results.length === 0
            ? `No posts match "${query}". Call list_posts to see every post.`
            : results
                .map(r => `- ${r.title} [${r.slug}] ${r.url}\n  ${r.snippet}`)
                .join('\n')
        ),
        structuredContent: { results },
      };
    }
  );

  server.registerTool(
    'get_post',
    {
      title: 'Get blog post',
      description:
        'Full Markdown text of one blog post, with its title, summary, date, and URL. Get slugs from list_posts or search_posts.',
      inputSchema: z.object({
        slug: z
          .string()
          .min(1)
          .max(200)
          .describe('Post slug, for example "i-fixed-a-bug-i-never-found".'),
      }),
      annotations: { title: 'Get blog post', ...READ_ONLY },
    },
    async ({ slug }) => {
      const { status, body } = renderMarkdown(['blog', slug], getPosts());
      if (status !== 200) {
        return {
          isError: true,
          content: text(
            `No post with slug "${slug}". Call list_posts or search_posts to find a valid slug.`
          ),
        };
      }
      return { content: text(body) };
    }
  );
}
