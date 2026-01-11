import { CONFIG } from '@/utils/config';

export const log = {
  debug: (...args: unknown[]) => {
    if (CONFIG.DEBUG) console.debug('[LinkParser]', ...args);
  },
  info: (...args: unknown[]) => {
    if (CONFIG.DEBUG) console.info('[LinkParser]', ...args);
  },
  warn: (...args: unknown[]) => {
    console.warn('[LinkParser]', ...args);
  },
  error: (...args: unknown[]) => {
    console.error('[LinkParser]', ...args);
  }
};
