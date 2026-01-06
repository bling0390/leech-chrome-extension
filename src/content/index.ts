import { LinkContextMessage, ShowToastMessage } from '@/utils/types';

const LAST_LINK = { text: '', href: '' };

const getLinkText = (el: HTMLElement | null) => {
  if (!el) return '';
  const text = (el.innerText || el.textContent || '').trim();
  return text;
};

const findLinkFromEvent = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null;
  if (!target) return null;
  return target.closest
    ? (target.closest('a') as HTMLAnchorElement | null)
    : null;
};

const sendLastLink = (link: HTMLAnchorElement | null) => {
  if (!link) return;
  const text = getLinkText(link);
  const href = link.href || '';
  LAST_LINK.text = text;
  LAST_LINK.href = href;
  const message: LinkContextMessage = {
    type: 'LINK_CONTEXT',
    payload: { text, href }
  };
  chrome.runtime.sendMessage(message);
};

window.addEventListener(
  'contextmenu',
  (event: MouseEvent) => {
    const link = findLinkFromEvent(event);
    if (link) sendLastLink(link);
  },
  { capture: true }
);

const ensureToastRoot = () => {
  let root = document.getElementById('link-parser-toast');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'link-parser-toast';
  root.style.cssText = [
    'position: fixed',
    'z-index: 2147483647',
    'right: 16px',
    'bottom: 16px',
    'max-width: 320px',
    'padding: 12px 14px',
    'border-radius: 10px',
    'background: rgba(20, 20, 20, 0.92)',
    'color: #fff',
    'font-size: 13px',
    'line-height: 1.4',
    'box-shadow: 0 8px 24px rgba(0,0,0,0.2)',
    'opacity: 0',
    'transform: translateY(6px)',
    'transition: opacity 0.18s ease, transform 0.18s ease'
  ].join(';');
  document.documentElement.appendChild(root);
  return root;
};

const showToast = (message: string) => {
  const root = ensureToastRoot();
  root.textContent = message;
  requestAnimationFrame(() => {
    root.style.opacity = '1';
    root.style.transform = 'translateY(0)';
  });
  setTimeout(() => {
    root.style.opacity = '0';
    root.style.transform = 'translateY(6px)';
  }, 2200);
};

chrome.runtime.onMessage.addListener((msg: ShowToastMessage) => {
  if (msg?.type === 'SHOW_TOAST') {
    showToast(msg.message || '');
  }
});
