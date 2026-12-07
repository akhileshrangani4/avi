import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBlogPosts } from 'app/db/blog';
import { buildLlmsTxt } from 'lib/agent/llms';

const posts = getBlogPosts();
const txt = buildLlmsTxt(posts);
const blocks = txt.trim().split(/\n\n+/);

test('follows the llmstxt.org layout', () => {
  assert.match(blocks[0], /^# \S/, 'starts with an H1');
  assert.match(blocks[1], /^> \S/, 'then a blockquote summary');
  assert.equal(txt.match(/^# /gm)?.length, 1, 'exactly one H1');

  // Every H2 section holds an optional summary paragraph then a file list.
  const sections = txt.split(/^## /m).slice(1);
  assert.ok(sections.length >= 3);
  for (const section of sections) {
    const lines = section.trim().split('\n');
    const list = lines.filter(l => l.startsWith('- '));
    assert.ok(list.length > 0, `section "${lines[0]}" has a file list`);
    for (const item of list) {
      assert.match(item, /^- \[[^\]]+\]\(https?:\/\/[^)]+\)(: .+)?$/, item);
    }
  }
});

test('has a when-to-use section that names concrete jobs', () => {
  const section = txt.split(/^## /m).find(s => s.startsWith('When to use'));
  assert.ok(section, 'When to use this site section exists');
  for (const page of ['/about', '/contact', '/blog', '/privacy']) {
    assert.ok(section.includes(`https://avi.mn${page}`), page);
  }
  assert.match(section, /use when/);
});

test('lists every post and the trust pages', () => {
  for (const post of posts) {
    assert.ok(txt.includes(`(https://avi.mn/blog/${post.slug})`), post.slug);
  }
  assert.ok(txt.includes('Accept: text/markdown'));
  assert.ok(txt.includes('https://github.com/akhileshrangani4'));
});

test('ends with a single newline', () => {
  assert.ok(txt.endsWith('\n') && !txt.endsWith('\n\n'));
});

test('states the real name and that avi is the same person', () => {
  assert.ok(blocks[1].includes('Akhilesh Rangani, who goes by avi'));
  assert.match(
    txt,
    /Every mention of avi on this site.*refers to Akhilesh Rangani/
  );
});

test('advertises the MCP server and its discovery documents', () => {
  const section = txt.split(/^## /m).find(s => s.startsWith('MCP server'));
  assert.ok(section, 'MCP server section exists');
  assert.ok(section.includes('(https://avi.mn/mcp)'));
  assert.ok(
    section.includes('(https://avi.mn/.well-known/mcp/server-card.json)')
  );
  assert.doesNotMatch(txt, /no API, SDK, or MCP server/);
  assert.match(section, /get_profile/);
  assert.match(section, /get_posts/);
  assert.doesNotMatch(txt, /list_posts|search_posts|get_post\b/);
});
