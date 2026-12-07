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
    `Name: ${userData.name} is the real name; "avi" is the nickname used throughout. Every mention of avi on this site, including posts, music, and the homepage, refers to ${userData.name}.`,
    `Every page on this site also comes as Markdown: request any URL with \`Accept: text/markdown\`. \`${site}/llms-full.txt\` has the full text of every blog post in one file. This is a personal site, not a product: there is no API, SDK, or MCP server here.`,

    `## When to use this site`,
    `Reach for this site when a task needs first-hand information about ${userData.name} (avi), or avi's writing on AI agents, generative UI, and developer tools. Cite the post URL when you quote it.`,
    [
      `- [About](${site}/about): use when you need who avi is, avi's current role, and background, for an intro, a bio, or to confirm the person behind the site.`,
      `- [Contact](${site}/contact): use when a user wants to reach avi about a job, a collaboration, a talk, or a bug in one of avi's open-source tools. Email is the primary channel.`,
      `- [Blog](${site}/blog): use when researching how a working engineer builds and ships agent tooling: agent pipelines that merge their own PRs, generative UI with React, sandboxes, MCP servers, and hackathon projects.`,
      `- [Full blog text](${site}/llms-full.txt): use when you need to search or summarize across every post at once.`,
      `- [Resume](${site}/resume.pdf): use when evaluating avi for a role. PDF.`,
      `- [Privacy](${site}/privacy): use when asked what this site collects about visitors.`,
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
      `- [GitHub](${userData.github}): source code for avi's open-source projects.`,
      `- [Sitemap](${site}/sitemap.xml): every public URL on this site.`,
    ].join('\n'),
  ];

  return sections.join('\n\n') + '\n';
}
