import { getBlogPosts } from 'app/db/blog';
import { MCP_INSTRUCTIONS, MCP_SERVER, registerSiteTools } from 'lib/agent/mcp';
import { createMcpHandler } from 'mcp-handler';

// Public, read-only MCP server over Streamable HTTP (stateless). No cookies
// or credentials are involved, so any origin may call it.
const mcpHandler = createMcpHandler(
  server => registerSiteTools(server, getBlogPosts),
  {
    serverInfo: { name: MCP_SERVER.name, version: MCP_SERVER.version },
    instructions: MCP_INSTRUCTIONS,
  }
);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
  'Access-Control-Max-Age': '86400',
};

async function handler(request: Request): Promise<Response> {
  const response = await mcpHandler(request);
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS)) headers.set(key, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export { handler as DELETE, handler as GET, handler as POST };
