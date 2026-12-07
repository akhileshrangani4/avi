import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preferredType } from 'lib/agent/accept';

// Test vectors from https://acceptmarkdown.com/guides/accept-parsing
const vectors: [string | null, string | null][] = [
  ['text/markdown', 'text/markdown'],
  ['text/markdown, text/html;q=0.8', 'text/markdown'],
  ['text/markdown, text/html, */*', 'text/markdown'],
  ['text/markdown, */*', 'text/markdown'],
  ['*/*, text/markdown', 'text/markdown'],
  ['text/*, text/markdown', 'text/markdown'],
  ['*/*, text/html', 'text/html'],
  ['text/html, text/markdown', 'text/html'],
  ['text/html;q=1.0, text/markdown;q=0.5', 'text/html'],
  ['text/html', 'text/html'],
  ['text/markdown;q=0, text/html', 'text/html'],
  [null, 'text/html'],
  ['', 'text/html'],
  ['*/*', 'text/html'],
  [
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'text/html',
  ],
  ['TEXT/MARKDOWN', 'text/markdown'],
  ['application/pdf', null],
  ['text/html;q=0, text/markdown;q=0', null],
];

for (const [accept, expected] of vectors) {
  test(`Accept: ${JSON.stringify(accept)} -> ${expected}`, () => {
    assert.equal(preferredType(accept), expected);
  });
}

test('text/markdown;q=0 alone leaves nothing acceptable', () => {
  // Markdown is rejected and nothing in the header matches HTML. proxy.ts
  // treats this as "not markdown" and serves the default HTML page.
  assert.equal(preferredType('text/markdown;q=0'), null);
});

test('a specific q=0 overrides a wildcard', () => {
  assert.equal(preferredType('text/html;q=0, */*'), 'text/markdown');
});
