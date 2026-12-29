export interface ApifyRunOptions {
  actorSlug: string;
  input: Record<string, unknown>;
  token: string;
  timeoutSecs?: number;
  maxTotalChargeUsd?: number;
  pollIntervalMs?: number;
  fetchImpl?: typeof fetch;
}

export interface ApifyActorResult {
  runId: string;
  status: string;
  datasetId: string;
  items: unknown[];
}

const APIFY_BASE_URL = 'https://api.apify.com/v2';

export function resolveApifyToken(explicitToken?: string): string | null {
  const candidate = (
    explicitToken ||
    process.env.APIFY_TOKEN ||
    process.env.APIFY_API_KEY ||
    ''
  ).trim();
  return candidate.length > 0 ? candidate : null;
}

/**
 * Starts an Apify Actor run asynchronously, polls until terminal state,
 * and returns the resulting dataset items. Uses zero external dependencies
 * beyond Node's built-in fetch so long-form 15-30m transcriptions never hit
 * HTTP gateway timeouts.
 */
export async function runApifyActor(opts: ApifyRunOptions): Promise<ApifyActorResult> {
  const fetcher = opts.fetchImpl ?? fetch;
  const timeoutSecs = Math.min(Math.max(opts.timeoutSecs ?? 600, 30), 900);
  const pollIntervalMs = Math.max(opts.pollIntervalMs ?? 2500, 200);

  const query = new URLSearchParams({ timeout: String(timeoutSecs) });
  if (typeof opts.maxTotalChargeUsd === 'number' && opts.maxTotalChargeUsd > 0) {
    query.set('maxTotalChargeUsd', String(opts.maxTotalChargeUsd));
  }

  const startUrl = `${APIFY_BASE_URL}/acts/${encodeURIComponent(opts.actorSlug)}/runs?${query.toString()}`;
  const startRes = await fetcher(startUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${opts.token}`,
      'User-Agent': 'video-audio-transcript-mcp/1.0.0'
    },
    body: JSON.stringify(opts.input),
    signal: AbortSignal.timeout(30_000)
  });

  if (!startRes.ok) {
    const errText = await startRes.text().catch(() => '');
    if (startRes.status === 401 || startRes.status === 403) {
      throw new Error(
        `Apify authentication failed (HTTP ${startRes.status}). Verify your APIFY_TOKEN or create a free token at https://console.apify.com/settings/integrations`
      );
    }
    throw new Error(`Failed to start Apify Actor ${opts.actorSlug} (HTTP ${startRes.status}): ${errText.slice(0, 300)}`);
  }

  const startPayload = (await startRes.json()) as {
    data?: { id?: string; status?: string; defaultDatasetId?: string; statusMessage?: string };
  };
  const runId = startPayload.data?.id;
  let status = startPayload.data?.status || 'READY';
  let datasetId = startPayload.data?.defaultDatasetId || '';
  let statusMessage = startPayload.data?.statusMessage || '';

  if (!runId) {
    throw new Error(`Apify API did not return a valid run ID for ${opts.actorSlug}.`);
  }

  const deadlineMs = Date.now() + (timeoutSecs + 30) * 1000;
  const terminalStates = new Set(['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT']);

  while (!terminalStates.has(status)) {
    if (Date.now() >= deadlineMs) {
      throw new Error(`Timed out waiting for Apify run ${runId} (${opts.actorSlug}) after ${timeoutSecs}s.`);
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));

    const pollRes = await fetcher(`${APIFY_BASE_URL}/actor-runs/${encodeURIComponent(runId)}`, {
      headers: {
        Authorization: `Bearer ${opts.token}`,
        'User-Agent': 'video-audio-transcript-mcp/1.0.0'
      },
      signal: AbortSignal.timeout(20_000)
    });

    if (!pollRes.ok) {
      if (pollRes.status >= 500) continue;
      const pollErr = await pollRes.text().catch(() => '');
      throw new Error(`Failed polling Apify run ${runId} (HTTP ${pollRes.status}): ${pollErr.slice(0, 240)}`);
    }

    const pollPayload = (await pollRes.json()) as {
      data?: { status?: string; defaultDatasetId?: string; statusMessage?: string };
    };
    status = pollPayload.data?.status || status;
    datasetId = pollPayload.data?.defaultDatasetId || datasetId;
    statusMessage = pollPayload.data?.statusMessage || statusMessage;
  }

  if (status !== 'SUCCEEDED') {
    throw new Error(
      `Apify run ${runId} (${opts.actorSlug}) ended with status ${status}${statusMessage ? `: ${statusMessage}` : ''}`
    );
  }

  let items: unknown[] = [];
  if (datasetId) {
    const dsRes = await fetcher(
      `${APIFY_BASE_URL}/datasets/${encodeURIComponent(datasetId)}/items?clean=true&format=json`,
      {
        headers: {
          Authorization: `Bearer ${opts.token}`,
          'User-Agent': 'video-audio-transcript-mcp/1.0.0'
        },
        signal: AbortSignal.timeout(30_000)
      }
    );
    if (dsRes.ok) {
      const parsed = await dsRes.json();
      if (Array.isArray(parsed)) {
        items = parsed;
      }
    }
  }

  return { runId, status, datasetId, items };
}
