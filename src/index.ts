#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import { resolveApifyToken, runApifyActor, type ApifyRunOptions } from './apifyClient.js';
import { MCP_TOOLS } from './tools.js';

export interface ServerConfig {
  apifyToken?: string;
  maxTotalChargeUsd?: number;
  runner?: (opts: ApifyRunOptions) => Promise<{ runId: string; status: string; datasetId: string; items: unknown[] }>;
}

export function createMcpServer(config: ServerConfig = {}): Server {
  const server = new Server(
    {
      name: 'video-audio-transcript-mcp',
      version: '1.0.0'
    },
    {
      capabilities: {
        tools: {}
      }
    }
  );

  // ListTools ALWAYS succeeds even when APIFY_TOKEN is not set yet,
  // ensuring automated MCP registries (Smithery, Glama, PulseMCP) index all tools cleanly.
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: MCP_TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      annotations: t.annotations
    }))
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params.name;
    const tool = MCP_TOOLS.find((t) => t.name === toolName);
    if (!tool) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Unknown tool "${toolName}". Available tools: ${MCP_TOOLS.map((t) => t.name).join(', ')}`
          }
        ]
      };
    }

    const token = resolveApifyToken(config.apifyToken);
    if (!token) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: [
              'Missing APIFY_TOKEN environment variable.',
              '1. Create a free Apify account ($5 monthly free credit included): https://apify.com?utm_source=video-audio-transcript-mcp',
              '2. Copy your Personal API Token from: https://console.apify.com/settings/integrations',
              '3. Set APIFY_TOKEN in your MCP client config and retry.'
            ].join('\n')
          }
        ]
      };
    }

    const rawArgs = (request.params.arguments ?? {}) as Record<string, unknown>;
    const actorInput = tool.buildActorInput(rawArgs);
    const runner = config.runner ?? runApifyActor;

    try {
      const result = await runner({
        actorSlug: tool.actorSlug,
        input: actorInput,
        token,
        maxTotalChargeUsd: config.maxTotalChargeUsd
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                tool: tool.name,
                actor: tool.actorSlug,
                runId: result.runId,
                count: result.items.length,
                items: result.items
              },
              null,
              2
            )
          }
        ]
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Error executing ${tool.name}: ${message}`
          }
        ]
      };
    }
  });

  return server;
}

function parseCliConfig(argv: string[]): ServerConfig {
  const out: ServerConfig = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--apify-token' && argv[i + 1]) {
      out.apifyToken = argv[++i];
    } else if (argv[i] === '--max-charge-usd' && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (Number.isFinite(n) && n > 0) out.maxTotalChargeUsd = n;
    }
  }
  const envMax = Number(process.env.APIFY_MAX_TOTAL_CHARGE_USD || '');
  if (!out.maxTotalChargeUsd && Number.isFinite(envMax) && envMax > 0) {
    out.maxTotalChargeUsd = envMax;
  }
  return out;
}

async function main() {
  const config = parseCliConfig(process.argv.slice(2));
  const server = createMcpServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith('index.js') || process.argv[1].endsWith('index.ts'));

if (isDirectExecution) {
  main().catch((err) => {
    console.error('Fatal MCP server error:', err);
    process.exit(1);
  });
}
