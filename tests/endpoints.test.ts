import assert from 'node:assert/strict';
import { test } from 'node:test';

const { GET } = await import('app/markdown/[[...path]]/route');
const { default: sitemap } = await import('app/sitemap');

function call(path: string[]) {
  return GET(new Request('https://avi.mn/markdown'), {
    params: Promise.resolve({ path }),
  });
}

test('markdown handler: 200 with markdown type, Vary and canonical link', async () => {
  const res = await call(['about']);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.equal(res.headers.get('vary'), 'Accept');
  assert.equal(
    res.headers.get('link'),
    '<https://avi.mn/about>; rel="canonical"'
  );
  assert.equal(res.headers.get('x-robots-tag'), null);
  assert.match(await res.text(), /^# about\n/);
});

test('markdown handler: homepage canonical is the site root', async () => {
  const res = await call([]);
  assert.equal(res.headers.get('link'), '<https://avi.mn/>; rel="canonical"');
});

test('markdown handler: 404 with a markdown body for unknown and odd paths', async () => {
  for (const path of [['__ora-404-probe'], ['100%'], ['blog', 'nope']]) {
    const res = await call(path);
    assert.equal(res.status, 404, path.join('/'));
    assert.equal(
      res.headers.get('content-type'),
      'text/markdown; charset=utf-8'
    );
    assert.equal(res.headers.get('vary'), 'Accept');
    assert.equal(res.headers.get('link'), null);
    assert.match(await res.text(), /llms\.txt/);
  }
});

test('sitemap lists the trust pages and llms.txt', async () => {
  const urls = (await sitemap()).map(entry => entry.url);
  for (const page of ['about', 'contact', 'privacy', 'llms.txt']) {
    assert.ok(urls.includes(`https://avi.mn/${page}`), page);
  }
});
