import { MCP_SERVER } from 'lib/agent/mcp';
import { userData } from 'lib/data';

// Discovery documents for the MCP server at /mcp. Protocol versions listed
// here are the ones tests/mcp.test.ts proves the server answers.
export const SUPPORTED_PROTOCOL_VERSIONS = [
  '2026-07-28',
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
];

const repository = {
  source: 'github',
  url: 'https://github.com/akhileshrangani4/avi',
};

export const SERVER_CARD_PATH = '/.well-known/mcp/server-card.json';

/** MCP server card (SEP-1649), served at /.well-known/mcp/server-card.json. */
export function serverCard() {
  return {
    $schema:
      'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: MCP_SERVER.name,
    title: MCP_SERVER.title,
    description: MCP_SERVER.description,
    version: MCP_SERVER.version,
    websiteUrl: userData.site,
    repository,
    remotes: [
      {
        type: 'streamable-http',
        url: MCP_SERVER.url,
        supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
      },
    ],
  };
}

/** MCP registry server.json (2025-12-11 schema), served at /server.json. */
export function serverJson() {
  return {
    $schema:
      'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
    name: MCP_SERVER.name,
    title: MCP_SERVER.title,
    description: MCP_SERVER.description,
    version: MCP_SERVER.version,
    websiteUrl: userData.site,
    repository,
    remotes: [{ type: 'streamable-http', url: MCP_SERVER.url }],
  };
}

/** Domain-level AI catalog, served at /.well-known/ai-catalog.json. */
export function aiCatalog() {
  return {
    specVersion: '1.0',
    entries: [
      {
        identifier: 'urn:air:avi.mn:mcp:site',
        type: 'application/mcp-server-card+json',
        url: `${userData.site}${SERVER_CARD_PATH}`,
      },
    ],
  };
}

export function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body, null, 2) + '\n', {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
