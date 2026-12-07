import { latestRelease, songs, type Song } from 'app/music/songs';
import { userData } from 'lib/data';
import { redirectMetadata, redirects } from 'lib/redirects';
import { staticPages, type StaticPage } from 'lib/pages';
import {
  hero,
  personDescription,
  projects,
  segmentsToMarkdown,
  workItems,
} from 'lib/site';

export type MarkdownPost = {
  slug: string;
  metadata: {
    title: string;
    publishedAt: string;
    summary: string;
    keywords?: string;
  };
  content: string;
};

export type MarkdownResult = { status: 200 | 404; body: string };

const site = userData.site;

// Root-relative links resolve against nothing once the Markdown leaves the
// browser, so point them at the site.
function absolutize(markdown: string): string {
  return markdown.replace(/\]\(\//g, `](${site}/`);
}

export function byNewest(posts: MarkdownPost[]): MarkdownPost[] {
  return [...posts].sort(
    (a, b) =>
      new Date(b.metadata.publishedAt).getTime() -
      new Date(a.metadata.publishedAt).getTime()
  );
}

function postLine(post: MarkdownPost): string {
  return `- [${post.metadata.title}](${site}/blog/${post.slug}) (${post.metadata.publishedAt}): ${post.metadata.summary}`;
}

function home(posts: MarkdownPost[]): string {
  return [
    `# ${userData.name} (avi)`,
    `> ${personDescription}`,
    `${hero.name} (${hero.realName}) ${hero.description}`,
    `## now`,
    workItems.map(item => `- ${segmentsToMarkdown(item.segments)}`).join('\n'),
    `## projects`,
    projects.map(p => `- [${p.title}](${p.url}): ${p.description}`).join('\n'),
    `## writing`,
    byNewest(posts).map(postLine).join('\n'),
    `## latest release`,
    `- [${latestRelease.title}](${site}/music/${latestRelease.slug}): ${latestRelease.meaning}, ${latestRelease.meta}`,
    `## pages`,
    [
      `- [about](${site}/about)`,
      `- [contact](${site}/contact)`,
      `- [privacy](${site}/privacy)`,
      `- [resume](${site}/resume)`,
      `- [llms.txt](${site}/llms.txt): index of this site for agents`,
    ].join('\n'),
    `## connect`,
    [
      `- email: [${userData.email}](mailto:${userData.email})`,
      `- github: ${userData.github}`,
      `- x: ${userData.x}`,
      `- linkedin: ${userData.linkedin}`,
    ].join('\n'),
  ].join('\n\n');
}

function blogIndex(posts: MarkdownPost[]): string {
  return [
    `# writing`,
    `> Blog posts by ${userData.name}, newest first. Full text of every post: ${site}/llms-full.txt`,
    byNewest(posts).map(postLine).join('\n'),
  ].join('\n\n');
}

function post(p: MarkdownPost): string {
  const meta = [
    `- url: ${site}/blog/${p.slug}`,
    `- published: ${p.metadata.publishedAt}`,
    `- author: ${userData.name}`,
  ];
  if (p.metadata.keywords) meta.push(`- keywords: ${p.metadata.keywords}`);
  return [
    `# ${p.metadata.title}`,
    `> ${p.metadata.summary}`,
    meta.join('\n'),
    absolutize(p.content),
  ].join('\n\n');
}

function song(s: Song): string {
  const lines = [
    `# ${s.title}`,
    `> ${s.meaning}. ${s.status} ${s.meta} by avi (${userData.name}).`,
    s.about,
  ];
  if (s.streamingLinks?.length) {
    lines.push(
      `## listen`,
      s.streamingLinks.map(l => `- [${l.name}](${l.url})`).join('\n')
    );
  }
  if (s.preSaveUrl) lines.push(`[pre-save](${s.preSaveUrl})`);
  return lines.join('\n\n');
}

function music(): string {
  return [
    `# music`,
    `> Songs written and produced by avi (${userData.name}).`,
    songs
      .map(
        s =>
          `- [${s.title}](${site}/music/${s.slug}): ${s.meaning}, ${s.status} ${s.meta}`
      )
      .join('\n'),
  ].join('\n\n');
}

function resume(): string {
  return [
    `# resume`,
    `> ${userData.name}'s resume.`,
    `The resume is a PDF: ${site}/resume.pdf`,
    `For a text summary of current work and projects, see ${site}/about or ${site}/.`,
  ].join('\n\n');
}

function staticPage(page: StaticPage): string {
  return [
    `# ${page.title}`,
    `> ${page.description}`,
    absolutize(page.body),
  ].join('\n\n');
}

function redirectPage(key: string, url: string): string {
  const meta = redirectMetadata[key];
  return [
    `# ${meta?.title ?? key}`,
    meta ? `> ${meta.description}` : '',
    `This page forwards to: ${url}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function notFoundMarkdown(pathname: string): string {
  return [
    `# 404: page not found`,
    `There is no page at \`${pathname}\` on ${site.replace('https://', '')}. It may have been renamed or never existed.`,
    `## where to look instead`,
    [
      `- [llms.txt](${site}/llms.txt): index of every page and post on this site, for agents`,
      `- [sitemap](${site}/sitemap.xml): every public URL`,
      `- [blog](${site}/blog): all posts`,
      `- [home](${site}/)`,
    ].join('\n'),
  ].join('\n\n');
}

/**
 * Markdown representation of a page, keyed by its path segments.
 * Unknown paths get a Markdown 404 that points at llms.txt and the sitemap.
 */
export function renderMarkdown(
  segments: string[],
  posts: MarkdownPost[]
): MarkdownResult {
  const [first, second, ...rest] = segments;
  const ok = (body: string): MarkdownResult => ({
    status: 200,
    body: body + '\n',
  });
  const missing = (): MarkdownResult => ({
    status: 404,
    body: notFoundMarkdown('/' + segments.join('/')) + '\n',
  });

  if (rest.length > 0) return missing();
  if (first === undefined) return ok(home(posts));

  if (second === undefined) {
    if (first === 'blog') return ok(blogIndex(posts));
    if (first === 'music') return ok(music());
    if (first === 'resume') return ok(resume());
    if (Object.hasOwn(staticPages, first)) {
      return ok(staticPage(staticPages[first as StaticPage['slug']]));
    }
    const target = Object.hasOwn(redirects, first)
      ? redirects[first]
      : undefined;
    if (target) return ok(redirectPage(first, target));
    return missing();
  }

  if (first === 'blog') {
    const match = posts.find(p => p.slug === second);
    return match ? ok(post(match)) : missing();
  }
  if (first === 'music') {
    const match = songs.find(s => s.slug === second);
    return match ? ok(song(match)) : missing();
  }
  return missing();
}

/** Every path with a Markdown representation, for prerendering. */
export function markdownPaths(posts: MarkdownPost[]): string[][] {
  return [
    [],
    ['blog'],
    ...posts.map(p => ['blog', p.slug]),
    ['music'],
    ...songs.map(s => ['music', s.slug]),
    ['resume'],
    ...Object.keys(staticPages).map(slug => [slug]),
    ...Object.keys(redirects)
      .filter(key => redirects[key])
      .map(key => [key]),
  ];
}
