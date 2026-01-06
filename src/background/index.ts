import { parseLink } from '@/utils/api';
import { log } from '@/utils/logger';
import {
  LinkContextMessage,
  LinkContextPayload,
  ParsePayload,
  ShowToastMessage
} from '@/utils/types';

const MENU_ID = 'parse-link-text';
const linkCache = new Map<number, LinkContextPayload>();

// Create the context menu entry for link elements.
const createMenu = () => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: '解析该链接文本',
    contexts: ['link']
  });
};

chrome.runtime.onInstalled.addListener(() => {
  createMenu();
});

// Handle menu click: build payload, call API, and notify user.
chrome.contextMenus.onClicked.addListener(
  async (info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) => {
    if (info.menuItemId !== MENU_ID) return;

    const tabId = tab?.id;
    const cached = tabId ? linkCache.get(tabId) : null;

    const selectionText = (info.selectionText || '').trim();
    const linkText = (
      typeof (info as { linkText?: string }).linkText === 'string'
        ? (info as { linkText?: string }).linkText
        : ''
    )?.trim();
    const cachedText = (cached?.text || '').trim();

    const finalText =
      selectionText || linkText || cachedText || info.linkUrl || '';
    const href = info.linkUrl || cached?.href || '';
    const pageUrl = info.pageUrl || tab?.url || '';

    const payload: ParsePayload = {
      linkText: finalText,
      href,
      pageUrl,
      timestamp: Date.now()
    };

    log.info('Parse request', payload);
    await notifyOrToast(tabId, `正在解析… ${finalText || href}`, pageUrl);

    const result = await parseLink(payload);
    if (result.ok) {
      const summary = result.result?.summary
        ? `\n${result.result.summary}`
        : '';
      await notifyOrToast(tabId, `解析成功${summary}`, pageUrl);
    } else {
      await notifyOrToast(
        tabId,
        `解析失败: ${result.error || 'Unknown error'}`,
        pageUrl
      );
    }
  }
);

// Cache last right-clicked link info per tab for fallback text.
chrome.runtime.onMessage.addListener((msg: LinkContextMessage, sender) => {
  if (msg?.type === 'LINK_CONTEXT') {
    const tabId = sender.tab?.id;
    if (tabId) linkCache.set(tabId, msg.payload || { text: '', href: '' });
  }
});

// Prefer system notification; fall back to in-page toast when unavailable.
const notifyOrToast = async (
  tabId: number | undefined,
  message: string,
  tabUrl?: string
) => {
  const notificationId = `link-parse-${Date.now()}`;
  return new Promise((resolve) => {
    if (!chrome.notifications) {
      sendToast(tabId, message, tabUrl).finally(resolve);
      return;
    }

    chrome.notifications.getPermissionLevel((level) => {
      if (chrome.runtime.lastError) {
        log.warn(
          'Notification permission check failed',
          chrome.runtime.lastError
        );
        sendToast(tabId, message, tabUrl).finally(resolve);
        return;
      }

      if (level !== 'granted') {
        log.warn('Notification permission not granted', { level });
        sendToast(tabId, message, tabUrl).finally(resolve);
        return;
      }

      const iconUrl = chrome.runtime.getURL('assets/icon-128.png');
      chrome.notifications.create(
        notificationId,
        {
          type: 'basic',
          iconUrl,
          title: 'Link Parser',
          message
        },
        () => {
          if (chrome.runtime.lastError) {
            log.warn('Notification failed', chrome.runtime.lastError);
            sendToast(tabId, message, tabUrl).finally(resolve);
            return;
          }
          resolve();
        }
      );
    });
  });
};

// Ask content script to show a lightweight toast in the page.
const sendToast = async (
  tabId: number | undefined,
  message: string,
  tabUrl?: string
) => {
  if (!tabId) return;
  if (!canInjectIntoTab(tabUrl)) return;
  try {
    const payload: ShowToastMessage = { type: 'SHOW_TOAST', message };
    await chrome.tabs.sendMessage(tabId, payload);
  } catch (err) {
    log.warn('Toast failed', err);
  }
};

const canInjectIntoTab = (tabUrl?: string) => {
  if (!tabUrl) return false;
  return tabUrl.startsWith('http://') || tabUrl.startsWith('https://');
};
