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
    const res = await fetch(CONFIG.API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }

    let data: ParseResponse | null = null;
    try {
      data = await res.json();
    } catch {
      return { ok: false, error: 'Invalid JSON response' };
    }

    if (data && data.ok) return data;
    return { ok: false, error: data?.error || 'Unknown server error' };
  } catch (err) {
    return { ok: false, error: normalizeError(err) };
  } finally {
    clearTimeout(timer);
  }
};
