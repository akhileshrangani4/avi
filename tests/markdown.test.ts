import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBlogPosts } from 'app/db/blog';
import { songs } from 'app/music/songs';
import { markdownPaths, renderMarkdown } from 'lib/agent/markdown';
import { staticPages } from 'lib/pages';

const posts = getBlogPosts();

test('homepage markdown carries the hero, work, projects, posts and contact', () => {
  const { status, body } = renderMarkdown([], posts);
  assert.equal(status, 200);
  assert.match(body, /^# Akhilesh Rangani \(avi\)\n/);
  assert.match(body, /Akhilesh Rangani, who goes by avi/);
  assert.match(body, /software engineer and musician in san francisco/);
  assert.match(body, /hey, i'm akhilesh rangani\./);
  assert.match(body, /i go by avi\./);
  assert.ok(body.includes('- x: https://x.com/akhileshrangani'));
  assert.doesNotMatch(body, /twitter/i);
  assert.match(body, /\[charming\]\(https:\/\/usecharming\.com\)/);
  assert.match(
    body,
    /\[agent-peek\]\(https:\/\/github\.com\/akhileshrangani4\/agent-peek\)/
  );
  for (const post of posts) {
    assert.ok(body.includes(`https://avi.mn/blog/${post.slug}`), post.slug);
  }
  assert.match(body, /https:\/\/avi\.mn\/llms\.txt/);
  assert.ok(body.includes('mailto:hi@avi.mn'));
  assert.doesNotMatch(body, /<[a-z]/i, 'no HTML in the markdown');
});

test('blog post markdown has title, summary, metadata and body', () => {
  const post = posts[0];
  const { status, body } = renderMarkdown(['blog', post.slug], posts);
  assert.equal(status, 200);
  assert.ok(body.startsWith(`# ${post.metadata.title}\n`));
  assert.ok(body.includes(`> ${post.metadata.summary}`));
  assert.ok(body.includes(`- published: ${post.metadata.publishedAt}`));
});

test('root-relative links are made absolute', () => {
  const fake = {
    slug: 'x',
    metadata: { title: 'x', publishedAt: '2026-01-01', summary: 's' },
    content: 'see [this](/blog/y) and [that](https://example.com)',
  };
  const { body } = renderMarkdown(['blog', 'x'], [fake]);
  assert.ok(body.includes('[this](https://avi.mn/blog/y)'));
  assert.ok(body.includes('[that](https://example.com)'));
});

test('blog index, music, songs and resume render', () => {
  for (const path of [
    ['blog'],
    ['music'],
    ['music', songs[0].slug],
    ['resume'],
  ]) {
    const { status, body } = renderMarkdown(path, posts);
    assert.equal(status, 200, path.join('/'));
    assert.match(body, /^# /);
  }
});

test('trust pages render as markdown with at least 500 characters', () => {
  for (const slug of ['about', 'contact', 'privacy'] as const) {
    const { status, body } = renderMarkdown([slug], posts);
    assert.equal(status, 200);
    assert.ok(staticPages[slug].body.length >= 500, `${slug} source length`);
    assert.ok(body.length >= 500, `${slug} rendered length`);
    assert.doesNotMatch(body, /\]\(\//, `${slug} has no relative links left`);
  }
});

test('unknown paths get a markdown 404 that points at llms.txt and the sitemap', () => {
  for (const path of [
    ['__ora-404-probe'],
    ['blog', 'no-such-post'],
    ['music', 'no-such-song'],
    ['blog', 'a', 'b'],
    ['constructor'],
    ['toString'],
  ]) {
    const { status, body } = renderMarkdown(path, posts);
    assert.equal(status, 404, path.join('/'));
    assert.ok(body.length >= 20);
    assert.ok(body.includes(`\`/${path.join('/')}\``));
    assert.ok(body.includes('https://avi.mn/llms.txt'));
    assert.ok(body.includes('https://avi.mn/sitemap.xml'));
  }
});

test('every prerendered markdown path renders 200', () => {
  for (const path of markdownPaths(posts)) {
    assert.equal(renderMarkdown(path, posts).status, 200, '/' + path.join('/'));
  }
});

test('copy follows the site style: no em dashes in new pages', () => {
  for (const page of Object.values(staticPages)) {
    assert.doesNotMatch(page.body, /—| - /, page.slug);
  }
});

test('song pages name the real person behind avi', () => {
  const { body } = renderMarkdown(['music', songs[0].slug], posts);
  assert.match(body, /by avi \(Akhilesh Rangani\)/);
});
