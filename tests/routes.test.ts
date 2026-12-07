import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

// lib/redirects reads env at import time; give the calendar route a target.
process.env.CAL_URL ??= 'https://cal.example/avi';

const { getBlogPosts } = await import('app/db/blog');
const { songs } = await import('app/music/songs');
const { renderMarkdown } = await import('lib/agent/markdown');
const { shouldServeMarkdown } = await import('lib/agent/routes');

const posts = getBlogPosts();
const appDir = path.resolve(import.meta.dirname, '..', 'app');

// One real value per dynamic segment, so each route can be exercised.
const SAMPLES: Record<string, string> = {
  'blog/[slug]': posts[0].slug,
  'music/[slug]': songs[0].slug,
  '[page]': 'calendar',
};

function routes(file: string): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry === file) found.push(path.relative(appDir, dir));
    }
  };
  walk(appDir);
  return found;
}

function samplePath(pattern: string): string {
  if (!pattern.includes('[')) return '/' + pattern;
  const sample = Object.entries(SAMPLES).find(([p]) => pattern === p);
  assert.ok(sample, `add a SAMPLES entry for the dynamic route app/${pattern}`);
  return '/' + pattern.replace(/\[[^\]]+\]/, sample[1]);
}

test('every page either has a markdown twin or is explicitly passed through', () => {
  for (const pattern of routes('page.tsx')) {
    const url = samplePath(pattern).replace(/\/$/, '') || '/';
    if (!shouldServeMarkdown(url)) continue;
    const segments = url.split('/').filter(Boolean);
    const { status } = renderMarkdown(segments, posts);
    assert.equal(
      status,
      200,
      `app/${pattern || '.'}/page.tsx has no markdown representation; add one to lib/agent/markdown.ts or a PASSTHROUGH_PREFIXES entry`
    );
  }
});

test('route handlers (feeds, files, auth, og) are never rewritten to markdown', () => {
  for (const file of ['route.ts', 'route.tsx']) {
    for (const pattern of routes(file)) {
      const url = '/' + pattern.replace(/\[+\.*([^\]]+)\]+/g, 'x');
      assert.equal(shouldServeMarkdown(url), false, url);
    }
  }
});

test('shouldServeMarkdown', () => {
  assert.equal(shouldServeMarkdown('/'), true);
  assert.equal(shouldServeMarkdown('/blog/hello-world'), true);
  assert.equal(shouldServeMarkdown('/does-not-exist'), true);
  assert.equal(shouldServeMarkdown('/guestbook'), false);
  assert.equal(shouldServeMarkdown('/admin'), false);
  assert.equal(shouldServeMarkdown('/api/blog/posts'), false);
  assert.equal(shouldServeMarkdown('/markdown/about'), false);
  assert.equal(shouldServeMarkdown('/llms.txt'), false);
  assert.equal(shouldServeMarkdown('/resume.pdf'), false);
  assert.equal(shouldServeMarkdown('/ogre'), true);
});

test('every footer link points at a real page', async () => {
  const { footerLinks } = await import('lib/site');
  const pages = new Set(routes('page.tsx').map(p => '/' + p));
  assert.ok(footerLinks.length >= 3);
  for (const link of footerLinks) {
    assert.ok(
      pages.has(link.path),
      `${link.path} has no app${link.path}/page.tsx`
    );
  }
});
