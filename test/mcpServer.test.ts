import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../dist/index.js';
import { runApifyActor } from '../dist/apifyClient.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..');

describe('video-audio-transcript-mcp protocol, stdio process, polling & security tests', () => {
  it('compiles entrypoint directly to dist/index.js and boots over real OS stdio subprocess (Glama / Docker parity)', async () => {
    const entryPath = join(REPO_ROOT, 'dist', 'index.js');
    assert.equal(existsSync(entryPath), true, 'dist/index.js must exist at root of dist/');

    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [entryPath],
      env: { PATH: process.env.PATH || '' }
    });
    const client = new Client({ name: 'stdio-e2e-test', version: '1.0.1' }, { capabilities: {} });

    await client.connect(transport);
    try {
      const { tools } = await client.listTools();
      assert.equal(tools.length, 5, 'Real stdio subprocess must return all 5 tools');
    } finally {
      await client.close();
    }
  });

  it('lists all 5 annotated MCP tools over InMemoryTransport even without APIFY_TOKEN', async () => {
    const prev = process.env.APIFY_TOKEN;
    delete process.env.APIFY_TOKEN;
    try {
      const server = createMcpServer();
      const client = new Client({ name: 'test-client', version: '1.0.1' }, { capabilities: {} });
      const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
      await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

      const { tools } = await client.listTools();
      assert.equal(tools.length, 5);
      for (const t of tools) {
        assert.ok(t.description && t.description.length > 40, `Tool ${t.name} must have rich description`);
        assert.equal(t.annotations?.readOnlyHint, true);
        assert.equal(t.annotations?.destructiveHint, false);
      }

      const missingTokenRes = await client.callTool({
        name: 'transcribe_video_or_audio',
        arguments: { urls: ['https://www.youtube.com/watch?v=jNQXAC9IVRw'] }
      });
      assert.equal(missingTokenRes.isError, true);

      await client.close();
      await server.close();
    } finally {
      if (prev !== undefined) process.env.APIFY_TOKEN = prev;
    }
  });

  it('routes tool calls to exact public Apify Actor slugs and returns structured JSON', async () => {
    let capturedSlug = '';
    let capturedInput: Record<string, unknown> = {};

    const server = createMcpServer({
      apifyToken: 'test_token_123',
      maxTotalChargeUsd: 0.5,
      runner: async (opts) => {
        capturedSlug = opts.actorSlug;
        capturedInput = opts.input;
        return {
          runId: 'run_abc',
          status: 'SUCCEEDED',
          datasetId: 'ds_abc',
          items: [{ status: 'succeeded', transcript: 'Hello world', srt: '1\n00:00:00,000 --> 00:00:02,000\nHello world\n' }]
        };
      }
    });

    const client = new Client({ name: 'test-client', version: '1.0.1' }, { capabilities: {} });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const res = await client.callTool({
      name: 'transcribe_video_or_audio',
      arguments: {
        urls: ['https://cdn.example.com/podcast.mp3'],
        includeSrt: true,
        includeVtt: true
      }
    });

    assert.notEqual(res.isError, true);
    assert.equal(capturedSlug, 'tweezing~fast-video-transcript-api');
    assert.deepEqual(capturedInput.urls, ['https://cdn.example.com/podcast.mp3']);
    assert.equal(capturedInput.includeVtt, true);

    await client.close();
    await server.close();
  });

  it('polls Apify async runs cleanly through READY -> RUNNING -> SUCCEEDED and fetches dataset items', async () => {
    let pollCalls = 0;
    const fakeFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/acts/tweezing~fast-video-transcript-api/runs')) {
        return new Response(
          JSON.stringify({ data: { id: 'r1', status: 'READY', defaultDatasetId: 'd1' } }),
          { status: 201 }
        );
      }
      if (url.includes('/actor-runs/r1')) {
        pollCalls++;
        const st = pollCalls === 1 ? 'RUNNING' : 'SUCCEEDED';
        return new Response(
          JSON.stringify({ data: { id: 'r1', status: st, defaultDatasetId: 'd1' } }),
          { status: 200 }
        );
      }
      if (url.includes('/datasets/d1/items')) {
        return new Response(JSON.stringify([{ transcript: 'Done' }]), { status: 200 });
      }
      return new Response('not found', { status: 404 });
    };

    const out = await runApifyActor({
      actorSlug: 'tweezing~fast-video-transcript-api',
      input: { urls: ['https://youtu.be/jNQXAC9IVRw'] },
      token: 'tok',
      pollIntervalMs: 200,
      fetchImpl: fakeFetch
    });

    assert.equal(out.status, 'SUCCEEDED');
    assert.equal(pollCalls, 2);
    assert.equal(out.items.length, 1);
  });

  it('ensures src/ only communicates with official Apify HTTPS endpoints', () => {
    const srcDir = join(REPO_ROOT, 'src');
    const urlRegex = /https?:\/\/[^\s'"`)]+/gi;
    for (const entry of readdirSync(srcDir)) {
      const full = join(srcDir, entry);
      if (statSync(full).isDirectory()) continue;
      const content = readFileSync(full, 'utf8');
      const urls = content.match(urlRegex) ?? [];
      for (const u of urls) {
        assert.ok(
          /^https:\/\/(api\.apify\.com|console\.apify\.com|apify\.com|example\.com)\b/i.test(u),
          `Unexpected external URL in ${entry}: ${u}`
        );
      }
    }
  });
});
