import assert from 'node:assert/strict';
import { test } from 'node:test';

const route = await import('app/mcp/route');
const { Client, StreamableHTTPClientTransport } =
  await import('@modelcontextprotocol/client');
const { getBlogPosts } = await import('app/db/blog');
const { MCP_SERVER, searchPosts } = await import('lib/agent/mcp');
const discovery = await import('lib/agent/mcp-discovery');

const posts = getBlogPosts();

// Route every client request straight into the Next route handlers.
async function fetchViaRoute(
  input: string | URL | Request,
  init?: RequestInit
) {
  const request = new Request(input, init);
  const method = request.method as 'GET' | 'POST' | 'DELETE';
  return route[method](request);
}

async function connect() {
  const client = new Client({ name: 'avi-mn-tests', version: '0.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_SERVER.url), {
      fetch: fetchViaRoute,
    })
  );
  return client;
}

function rpc(version: string, body: Record<string, unknown>) {
  return route.POST(
    new Request(MCP_SERVER.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': version,
        'mcp-method': String(body.method),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...body }),
    })
  );
}

// Responses come back as JSON or as a one-event SSE stream.
async function rpcResult(res: Response) {
  const raw = await res.text();
  const json = raw.startsWith('{')
    ? raw
    : raw
        .split('\n')
        .find(line => line.startsWith('data: '))!
        .slice('data: '.length);
  return JSON.parse(json);
}

function postsOf(result: { structuredContent?: unknown }) {
  return (result.structuredContent as { posts: Record<string, any>[] }).posts;
}

test('the official client connects and sees two read-only tools', async () => {
  const client = await connect();
  assert.equal(client.getServerVersion()?.name, 'mn.avi/site');
  assert.match(
    client.getInstructions() ?? '',
    /Akhilesh Rangani, who goes by avi/
  );
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ['get_posts', 'get_profile']);
  for (const tool of tools) {
    assert.ok(
      tool.title && tool.description && tool.description.length > 40,
      tool.name
    );
    assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
    assert.equal(tool.annotations?.destructiveHint, false, tool.name);
    assert.equal(tool.annotations?.openWorldHint, false, tool.name);
  }
  await client.close();
});

test('get_profile names the real person and the public contact', async () => {
  const client = await connect();
  const result = await client.callTool({ name: 'get_profile', arguments: {} });
  const profile = result.structuredContent as Record<string, any>;
  assert.equal(profile.name, 'Akhilesh Rangani');
  assert.equal(profile.goesBy, 'avi');
  assert.equal(profile.email, 'hi@avi.mn');
  assert.equal(profile.links.x, 'https://x.com/akhileshrangani');
  assert.ok(profile.projects.length > 0);
  await client.close();
});

test('get_posts with no arguments lists every post, newest first', async () => {
  const client = await connect();
  const listed = postsOf(
    await client.callTool({ name: 'get_posts', arguments: {} })
  );
  assert.equal(listed.length, posts.length);
  assert.ok(listed[0].publishedAt >= listed[listed.length - 1].publishedAt);
  assert.ok(
    listed.every(p => p.content === undefined && p.snippet === undefined)
  );

  const limited = await client.callTool({
    name: 'get_posts',
    arguments: { limit: 2 },
  });
  assert.equal(postsOf(limited).length, 2);
  await client.close();
});

test('get_posts with a query searches and returns snippets', async () => {
  const client = await connect();
  const result = await client.callTool({
    name: 'get_posts',
    arguments: { query: 'oauth reviewer' },
  });
  const [top] = postsOf(result);
  assert.equal(top.slug, 'i-fixed-a-bug-i-never-found');
  assert.ok(top.snippet.length > 0);
  assert.equal(top.score, undefined, 'internal score stays internal');

  const none = await client.callTool({
    name: 'get_posts',
    arguments: { query: 'zzqqxx' },
  });
  assert.deepEqual(postsOf(none), []);
  assert.match((none.content as any)[0].text, /No posts match/);
  await client.close();
});

test('get_posts with a slug returns the full post; slug wins over query', async () => {
  const client = await connect();
  const result = await client.callTool({
    name: 'get_posts',
    arguments: { slug: 'i-fixed-a-bug-i-never-found', query: 'hackathon' },
  });
  assert.ok(!result.isError);
  const [post] = postsOf(result);
  assert.equal(post.slug, 'i-fixed-a-bug-i-never-found');
  assert.match(post.content, /^# i fixed a bug i never found\n/);
  assert.match(
    (result.content as any)[0].text,
    /^# i fixed a bug i never found\n/
  );

  const missing = await client.callTool({
    name: 'get_posts',
    arguments: { slug: 'nope' },
  });
  assert.equal(missing.isError, true);
  assert.match((missing.content as any)[0].text, /get_posts/);
  await client.close();
});

test('bad tool input is rejected, not crashed on', async () => {
  const client = await connect();
  for (const args of [{ query: '' }, { limit: 0 }, { slug: 5 }]) {
    const result = await client.callTool({
      name: 'get_posts',
      arguments: args,
    });
    assert.equal(result.isError, true, JSON.stringify(args));
  }
  await client.close();
});

test('every protocol version the server card claims actually works', async () => {
  for (const version of discovery.SUPPORTED_PROTOCOL_VERSIONS) {
    if (version === '2026-07-28') {
      const meta = {
        'io.modelcontextprotocol/protocolVersion': version,
        'io.modelcontextprotocol/clientInfo': { name: 't', version: '0' },
        'io.modelcontextprotocol/clientCapabilities': {},
      };
      const res = await rpc(version, {
        method: 'server/discover',
        params: { _meta: meta },
      });
      assert.equal(res.status, 200, version);
      const { result } = await rpcResult(res);
      assert.ok(result.supportedVersions.includes(version));
      continue;
    }
    const res = await rpc(version, {
      method: 'initialize',
      params: {
        protocolVersion: version,
        capabilities: {},
        clientInfo: { name: 't', version: '0' },
      },
    });
    assert.equal(res.status, 200, version);
    const { result } = await rpcResult(res);
    assert.equal(result.protocolVersion, version);
  }
});

test('CORS lets browser-based MCP clients connect', async () => {
  const preflight = route.OPTIONS();
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
  assert.match(preflight.headers.get('access-control-allow-methods')!, /POST/);
  assert.match(
    preflight.headers.get('access-control-allow-headers')!,
    /Mcp-Protocol-Version/
  );

  const res = await rpc('2025-11-25', {
    method: 'initialize',
    params: {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 't', version: '0' },
    },
  });
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.match(
    res.headers.get('access-control-expose-headers')!,
    /Mcp-Session-Id/
  );
});

test('searchPosts ranks title matches first and ignores empty queries', () => {
  assert.deepEqual(searchPosts(posts, '   ', 5), []);
  assert.deepEqual(searchPosts(posts, 'zzqqxx', 5), []);
  const [top] = searchPosts(posts, 'hackathons', 5);
  assert.match(top.title, /hackathon/);
});

test('discovery documents agree with the server and the registry schema', async () => {
  const card = discovery.serverCard();
  const registry = discovery.serverJson();
  for (const doc of [card, registry]) {
    // Constraints from the 2025-12-11 server.json schema.
    assert.match(doc.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    assert.ok(doc.description.length >= 1 && doc.description.length <= 100);
    assert.ok(doc.title.length >= 1 && doc.title.length <= 100);
    assert.ok(doc.version);
    assert.ok(new URL(doc.websiteUrl));
    assert.ok(doc.repository.url && doc.repository.source);
    assert.equal(doc.remotes[0].type, 'streamable-http');
    assert.equal(doc.remotes[0].url, 'https://avi.mn/mcp');
  }
  assert.deepEqual(
    card.remotes[0].supportedProtocolVersions,
    discovery.SUPPORTED_PROTOCOL_VERSIONS
  );

  const catalog = discovery.aiCatalog();
  assert.equal(catalog.entries[0].type, 'application/mcp-server-card+json');
  assert.equal(
    catalog.entries[0].url,
    'https://avi.mn/.well-known/mcp/server-card.json'
  );

  for (const path of [
    '.well-known/mcp/server-card.json',
    '.well-known/ai-catalog.json',
    'server.json',
  ]) {
    const { GET } = await import(`app/${path}/route`);
    const res = GET();
    assert.equal(
      res.headers.get('content-type'),
      'application/json; charset=utf-8',
      path
    );
    assert.equal(res.headers.get('access-control-allow-origin'), '*', path);
    assert.ok(JSON.parse(await res.text()), path);
  }
});
