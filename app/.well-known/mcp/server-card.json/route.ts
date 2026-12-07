import { serverCard, jsonResponse } from 'lib/agent/mcp-discovery';

export const dynamic = 'force-static';

export function GET() {
  return jsonResponse(serverCard());
}
