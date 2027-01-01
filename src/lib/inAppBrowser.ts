export type InAppBrowserApp =
  | 'line'
  | 'messenger'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'other';

export type MobileOS = 'ios' | 'android' | 'other';

export interface InAppBrowserInfo {
  isInApp: boolean;
  app: InAppBrowserApp;
  appLabel: string;
  os: MobileOS;
  canDirectOpenExternal: boolean;
}

export function detectInAppBrowser(
  ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
): InAppBrowserInfo {
  const os: MobileOS = /iPhone|iPad|iPod/i.test(ua)
    ? 'ios'
    : /Android/i.test(ua)
      ? 'android'
      : 'other';

  let isInApp = false;
  let app: InAppBrowserApp = 'other';
  let appLabel = '';

  if (/\bLine\//i.test(ua)) {
    isInApp = true;
    app = 'line';
    appLabel = 'LINE';
  } else if (/Messenger|FB_IAB.*Orca|FBAN\/Messenger/i.test(ua)) {
    isInApp = true;
    app = 'messenger';
    appLabel = 'Messenger';
  } else if (/Instagram/i.test(ua)) {
    isInApp = true;
    app = 'instagram';
    appLabel = 'Instagram';
  } else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) {
    isInApp = true;
    app = 'facebook';
    appLabel = 'Facebook';
  } else if (/BytedanceWebview|TikTok|musical_ly/i.test(ua)) {
    isInApp = true;
    app = 'tiktok';
    appLabel = 'TikTok';
  } else if (os === 'android' && /;\s*wv\)/i.test(ua)) {
    isInApp = true;
    app = 'other';
    appLabel = 'แอปนี้';
  }

  return {
    isInApp,
    app,
    appLabel,
    os,
    canDirectOpenExternal: isInApp && (app === 'line' || os === 'android'),
  };
}

export function getCleanShareUrl(href: string): string {
  try {
    const url = new URL(href);
    url.searchParams.delete('openExternalBrowser');
    return url.toString();
  } catch {
    return href;
  }
}

export function buildLineExternalUrl(href: string): string {
  try {
    const url = new URL(href);
    url.searchParams.set('openExternalBrowser', '1');
    return url.toString();
  } catch {
    const sep = href.includes('?') ? '&' : '?';
    return href.includes('openExternalBrowser=1') ? href : `${href}${sep}openExternalBrowser=1`;
  }
}

export function buildAndroidChromeIntentUrl(href: string): string {
  try {
    const u = new URL(href);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return href;
    }
    const scheme = u.protocol.replace(':', '');
    const fallback = encodeURIComponent(getCleanShareUrl(href));
    return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
  } catch {
    return href;
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted in-app WebViews
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}
