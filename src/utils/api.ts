import { CONFIG } from '@/utils/config';
import { log } from '@/utils/logger';
import { ParsePayload, ParseResponse } from '@/utils/types';

// Normalize unknown error shapes into a readable string.
const normalizeError = (err: unknown) => {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  if (err instanceof Error && err.message) return err.message;
  if (
    typeof err === 'object' &&
    'message' in err &&
    typeof (err as { message?: unknown }).message === 'string'
  ) {
    return (err as { message: string }).message;
  }
  return 'Unknown error';
};

const parseJsonSafe = async (res: Response) => {
  try {
    return await res.json();
  } catch {
    return null;
  }
};

const generateRequestId = (length = 32) => {
  const alphabet =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(length);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * alphabet.length);
    }
  }
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
};

type LeechResponse =
  | {
      code: number;
      message?: string;
      requestId?: string;
      data?: { taskId?: string; status?: string };
    }
  | null;

const buildRequestBody = (payload: ParsePayload) => {
  const link = payload.href || payload.linkText || payload.pageUrl || '';
  return {
    link,
    path: CONFIG.DEFAULT_PATH,
    tool: CONFIG.DEFAULT_TOOL
  };
};

const buildHeaders = () => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-REQUEST-ID': generateRequestId(32)
  };
  if (CONFIG.API_KEY) headers['X-API-Key'] = CONFIG.API_KEY;
  return headers;
};

// Parse link text via real API with timeout and error handling.
export const parseLink = async (
  payload: ParsePayload
): Promise<ParseResponse> => {
  const requestBody = buildRequestBody(payload);
  if (!requestBody.link) {
    return { ok: false, error: '缺少链接' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

  try {
    log.debug('Calling real API', requestBody);

    const res = await fetch(CONFIG.API_ENDPOINT, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    const cloned = res.clone();
    const data = (await parseJsonSafe(cloned)) as LeechResponse;
    const rawText = data ? null : await res.text().catch(() => null);

    if (!res.ok) {
      const message = data?.message || rawText || `HTTP ${res.status}`;
      return { ok: false, error: message };
    }

    if (!data) {
      return { ok: false, error: 'Invalid JSON response' };
    }

    if (typeof data.code !== 'number') {
      return { ok: false, error: 'Invalid response format' };
    }

    if (data.code !== 0) {
      return { ok: false, error: data.message || `Error code ${data.code}` };
    }

    const taskId = data.data?.taskId;
    const status = data.data?.status || 'QUEUED';
    const summary = taskId ? `${status} (#${taskId})` : status;

    return { ok: true, result: { summary, id: taskId } };
  } catch (err) {
    return { ok: false, error: normalizeError(err) };
  } finally {
    clearTimeout(timer);
  }
};
