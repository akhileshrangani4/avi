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
- Call get_posts for his writing: with no arguments it lists every post, newest first; with a query it searches; with a slug it returns that post's full text. Cite ${userData.site}/blog/<slug> when quoting.`;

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
    'get_posts',
    {
      title: 'Get blog posts',
      description:
        "avi's blog posts on AI agents, generative UI, and developer tools. No arguments: list every post, newest first. query: full-text search with snippets. slug: the full Markdown text of that post.",
      inputSchema: z.object({
        slug: z
          .string()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'Return the full text of this post, for example "i-fixed-a-bug-i-never-found". Takes precedence over query.'
          ),
        query: z
          .string()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'Search titles, summaries, keywords, and body, for example "mcp oauth".'
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe(
            'Maximum posts to return. Defaults to 5 for a search and all posts otherwise.'
          ),
      }),
      outputSchema: z.object({
        posts: z.array(
          postSummary.extend({
            snippet: z.string().optional(),
            content: z.string().optional(),
          })
        ),
      }),
      annotations: { title: 'Get blog posts', ...READ_ONLY },
    },
    async ({ slug, query, limit }) => {
      const all = getPosts();

      if (slug) {
        const post = all.find(p => p.slug === slug);
        if (!post) {
          return {
            isError: true,
            content: text(
              `No post with slug "${slug}". Call get_posts with no arguments or a query to find one.`
            ),
          };
        }
        const { body } = renderMarkdown(['blog', slug], all);
        return {
          content: text(body),
          structuredContent: { posts: [{ ...summarize(post), content: body }] },
        };
      }

      if (query) {
        const hits = searchPosts(all, query, limit ?? 5);
        const posts = hits.map(({ score: _score, ...hit }) => hit);
        return {
          content: text(
            posts.length === 0
              ? `No posts match "${query}". Call get_posts with no arguments to see every post.`
              : posts
                  .map(p => `- ${p.title} [${p.slug}] ${p.url}\n  ${p.snippet}`)
                  .join('\n')
          ),
          structuredContent: { posts },
        };
      }

      const posts = byNewest(all)
        .slice(0, limit ?? all.length)
        .map(summarize);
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
}
