import { CONFIG } from '@/utils/config';
import { log } from '@/utils/logger';
import { ParsePayload, ParseResponse } from '@/utils/types';

// Promise-based delay helper for mock latency.
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulate server parsing with randomized success/failure.
const mockParse = async (payload: ParsePayload): Promise<ParseResponse> => {
  await sleep(600 + Math.random() * 800);
  const ok = Math.random() > 0.25;
  if (ok) {
    return {
      ok: true,
      result: {
        summary: `解析成功: ${payload.linkText}`,
        id: Math.random().toString(36).slice(2, 10)
      }
    };
  }
  return {
    ok: false,
    error: 'Mock: Invalid link text'
  };
};

// Normalize unknown error shapes into a readable string.
const normalizeError = (err: unknown) => {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  if (err.message) return err.message;
  return 'Unknown error';
};

const pickString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
};

const buildRealRequestBody = (payload: ParsePayload) => ({
  link: payload.href || payload.linkText || payload.pageUrl || '',
  target: CONFIG.API_TARGET,
  path: CONFIG.API_PATH
});

const pickId = (data: unknown) => {
  if (!data || typeof data !== 'object') return undefined;
  const anyData = data as Record<string, unknown>;
  const candidate =
    anyData.id ??
    (anyData.data as Record<string, unknown> | undefined)?.id ??
    (anyData.result as Record<string, unknown> | undefined)?.id;
  return typeof candidate === 'string' ? candidate : undefined;
};

const parseJsonSafe = async (res: Response) => {
  try {
    return await res.json();
  } catch {
    return null;
  }
};

// Parse link text via mock or real API with timeout and error handling.
export const parseLink = async (
  payload: ParsePayload
): Promise<ParseResponse> => {
  if (CONFIG.USE_MOCK) {
    log.debug('Using mock API', payload);
    return mockParse(payload);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

  try {
    const requestBody = buildRealRequestBody(payload);
    log.debug('Calling real API', requestBody);

    const res = await fetch(CONFIG.API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    const cloned = res.clone();
    const data = await parseJsonSafe(cloned);
    const rawText = data ? null : await res.text().catch(() => null);

    if (!res.ok) {
      const error =
        pickString(
          data?.error,
          data?.message,
          data?.msg,
          rawText || undefined
        ) || `HTTP ${res.status}`;
      return { ok: false, error };
    }

    if (!data) {
      return { ok: false, error: 'Invalid JSON response' };
    }

    const summary =
      pickString(
        data.message,
        data.msg,
        data.result,
        (data.data as { message?: string; msg?: string } | undefined)
          ?.message,
        (data.data as { message?: string; msg?: string } | undefined)?.msg
      ) || '任务已提交';

    return {
      ok: true,
      result: {
        summary,
        id: pickId(data)
      }
    };
  } catch (err) {
    return { ok: false, error: normalizeError(err) };
  } finally {
    clearTimeout(timer);
  }
};
