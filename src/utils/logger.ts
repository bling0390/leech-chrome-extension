import { CONFIG } from '@/utils/config';

export const log = {
  debug: (...args) => {
    if (CONFIG.DEBUG) console.debug('[LinkParser]', ...args);
  },
  info: (...args) => {
    if (CONFIG.DEBUG) console.info('[LinkParser]', ...args);
  },
  warn: (...args) => {
    console.warn('[LinkParser]', ...args);
  },
  error: (...args) => {
    console.error('[LinkParser]', ...args);
  }
};
