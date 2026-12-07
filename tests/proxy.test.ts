import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NextRequest } from 'next/server';

const { config, proxy } = await import('../proxy');

function run(pathname: string, accept?: string) {
  const headers = accept ? { accept } : undefined;
  const res = proxy(new NextRequest(`https://avi.mn${pathname}`, { headers }));
  return res.headers.get('x-middleware-rewrite');
}

test('markdown requests are rewritten to the markdown handler', () => {
  assert.equal(run('/', 'text/markdown'), 'https://avi.mn/markdown');
  assert.equal(
    run('/about', 'text/markdown, text/html, */*'),
    'https://avi.mn/markdown/about'
  );
  assert.equal(
    run('/__ora-404-probe', 'text/markdown'),
    'https://avi.mn/markdown/__ora-404-probe'
  );
});

test('browsers, wildcard clients and q=0 keep the HTML page', () => {
  assert.equal(run('/', 'text/html,application/xhtml+xml,*/*;q=0.8'), null);
  assert.equal(run('/', '*/*'), null);
  assert.equal(run('/', undefined), null);
  assert.equal(run('/', 'text/markdown;q=0, text/html'), null);
  assert.equal(run('/', 'text/html, text/markdown'), null);
});

test('passthrough routes are never rewritten', () => {
  assert.equal(run('/guestbook', 'text/markdown'), null);
  assert.equal(run('/llms.txt', 'text/markdown'), null);
  assert.equal(run('/resume.pdf', 'text/markdown'), null);
});

test('both representations of a page vary on Accept; passthrough paths do not', () => {
  const vary = (pathname: string, accept?: string) =>
    proxy(
      new NextRequest(`https://avi.mn${pathname}`, {
        headers: accept ? { accept } : undefined,
      })
    ).headers.get('vary');
  assert.equal(vary('/', 'text/markdown'), 'Accept');
  assert.equal(vary('/', 'text/html'), 'Accept');
  assert.equal(vary('/blog/hello-world'), 'Accept');
  assert.equal(vary('/guestbook', 'text/html'), null);
});

test('the matcher skips internals, API routes and files', () => {
  const [source] = config.matcher;
  const re = new RegExp(`^${source}$`);
  for (const path of ['/', '/about', '/blog/hello-world', '/__probe']) {
    assert.ok(re.test(path), path);
  }
  for (const path of [
    '/_next/static/chunk.js',
    '/api/blog/posts',
    '/llms.txt',
    '/resume.pdf',
    '/images/home/me.jpg',
  ]) {
    assert.ok(!re.test(path), path);
  }
});
