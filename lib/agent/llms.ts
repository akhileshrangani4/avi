import { byNewest, type MarkdownPost } from 'lib/agent/markdown';
import { userData } from 'lib/data';
import { personDescription, projects } from 'lib/site';

// /llms.txt, per https://llmstxt.org: H1, blockquote summary, free-form
// details (no H1/H2), then H2 sections that each hold a short summary and a
// list of `[name](url): notes` links.
export function buildLlmsTxt(posts: MarkdownPost[]): string {
  const site = userData.site;
  const sorted = byNewest(posts);

  const sections = [
    `# ${userData.name}`,
    `> Personal site and blog of ${userData.name}. ${personDescription}`,
    `Name: ${userData.name} is his real name; "avi" is what he goes by. Every mention of avi on this site, including posts, music, and the homepage, refers to ${userData.name}.`,
    `Every page on this site also comes as Markdown: request any URL with \`Accept: text/markdown\`. \`${site}/llms-full.txt\` has the full text of every blog post in one file. There is also a read-only MCP server at \`${site}/mcp\` (Streamable HTTP, no auth) with tools to get avi's profile and to list, search, and read his posts.`,

    `## When to use this site`,
    `Reach for this site when a task needs first-hand information about ${userData.name} (avi), or avi's writing on AI agents, generative UI, and developer tools. Cite the post URL when you quote it.`,
    [
      `- [About](${site}/about): use when you need who avi is, his current role, and background, for an intro, a bio, or to confirm the person behind the site.`,
      `- [Contact](${site}/contact): use when a user wants to reach avi about a job, a collaboration, a talk, or a bug in one of his open-source tools. Email is the primary channel.`,
      `- [Blog](${site}/blog): use when researching how a working engineer builds and ships agent tooling: agent pipelines that merge their own PRs, generative UI with React, sandboxes, MCP servers, and hackathon projects.`,
      `- [Full blog text](${site}/llms-full.txt): use when you need to search or summarize across every post at once.`,
      `- [Resume](${site}/resume.pdf): use when evaluating avi for a role. PDF.`,
      `- [Privacy](${site}/privacy): use when asked what this site collects about visitors.`,
    ].join('\n'),

    `## MCP server`,
    `Connect any Streamable HTTP MCP client to ${site}/mcp. No authentication. Tools: get_profile (who avi is and how to reach him) and get_posts (list, search, or read his posts).`,
    [
      `- [MCP endpoint](${site}/mcp): Streamable HTTP, stateless, read-only. Protocol versions 2026-07-28 and 2025-03-26 through 2025-11-25.`,
      `- [Server card](${site}/.well-known/mcp/server-card.json): MCP server card with the endpoint and supported protocol versions.`,
      `- [server.json](${site}/server.json): MCP registry metadata.`,
    ].join('\n'),

    `## Blog Posts`,
    sorted
      .map(
        post =>
          `- [${post.metadata.title}](${site}/blog/${post.slug}): ${post.metadata.summary}`
      )
      .join('\n'),

    `## Projects`,
    projects.map(p => `- [${p.title}](${p.url}): ${p.description}`).join('\n'),

    `## Optional`,
    [
      `- [Music](${site}/music): songs avi writes and produces, with streaming links.`,
      `- [GitHub](${userData.github}): source code for his open-source projects.`,
      `- [Sitemap](${site}/sitemap.xml): every public URL on this site.`,
    ].join('\n'),
  ];

  return sections.join('\n\n') + '\n';
}
