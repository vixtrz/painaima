import { describe, expect, it } from 'vitest';
import {
  buildAndroidChromeIntentUrl,
  buildLineExternalUrl,
  detectInAppBrowser,
  getCleanShareUrl,
} from '../inAppBrowser';

describe('detectInAppBrowser', () => {
  it('detects LINE on iOS and Android', () => {
    const lineIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.5.0';
    expect(detectInAppBrowser(lineIos)).toEqual({
      isInApp: true,
      app: 'line',
      appLabel: 'LINE',
      os: 'ios',
      canDirectOpenExternal: true,
    });

    const lineAndroid =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36 Line/14.5.2/IAB';
    expect(detectInAppBrowser(lineAndroid)).toEqual({
      isInApp: true,
      app: 'line',
      appLabel: 'LINE',
      os: 'android',
      canDirectOpenExternal: true,
    });
  });

  it('detects Messenger before generic Facebook on iOS and Android', () => {
    const messengerIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E219 [FBAN/MessengerForiOS;FBAV/450.0.0]';
    expect(detectInAppBrowser(messengerIos)).toEqual({
      isInApp: true,
      app: 'messenger',
      appLabel: 'Messenger',
      os: 'ios',
      canDirectOpenExternal: false,
    });

    const messengerAndroid =
      'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/450.0.0.1]';
    expect(detectInAppBrowser(messengerAndroid)).toEqual({
      isInApp: true,
      app: 'messenger',
      appLabel: 'Messenger',
      os: 'android',
      canDirectOpenExternal: true,
    });
  });

  it('detects Facebook, Instagram, TikTok, and generic Android WebView', () => {
    const fbIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 [FBAN/FBIOS;FBAV/460.0.0]';
    expect(detectInAppBrowser(fbIos)).toMatchObject({
      isInApp: true,
      app: 'facebook',
      appLabel: 'Facebook',
      os: 'ios',
      canDirectOpenExternal: false,
    });

    const igIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 330.0.0';
    expect(detectInAppBrowser(igIos)).toMatchObject({
      isInApp: true,
      app: 'instagram',
      appLabel: 'Instagram',
      os: 'ios',
      canDirectOpenExternal: false,
    });

    const tiktokAndroid =
      'Mozilla/5.0 (Linux; Android 13; Pixel 7; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36 BytedanceWebview/d8a21c6';
    expect(detectInAppBrowser(tiktokAndroid)).toMatchObject({
      isInApp: true,
      app: 'tiktok',
      appLabel: 'TikTok',
      os: 'android',
      canDirectOpenExternal: true,
    });

    const genericWv =
      'Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36';
    expect(detectInAppBrowser(genericWv)).toMatchObject({
      isInApp: true,
      app: 'other',
      appLabel: 'แอปนี้',
      os: 'android',
      canDirectOpenExternal: true,
    });
  });

  it('ignores normal mobile and desktop browsers', () => {
    const safariIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
    expect(detectInAppBrowser(safariIos).isInApp).toBe(false);

    const chromeAndroid =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
    expect(detectInAppBrowser(chromeAndroid).isInApp).toBe(false);

    const desktopChrome =
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
    expect(detectInAppBrowser(desktopChrome).isInApp).toBe(false);
  });
});

describe('external browser URL builders', () => {
  it('builds LINE external URL without duplicating parameter', () => {
    expect(buildLineExternalUrl('https://vixtrz.github.io/painaima/')).toBe(
      'https://vixtrz.github.io/painaima/?openExternalBrowser=1',
    );
    expect(buildLineExternalUrl('https://vixtrz.github.io/painaima/?ref=chat')).toBe(
      'https://vixtrz.github.io/painaima/?ref=chat&openExternalBrowser=1',
    );
    expect(
      buildLineExternalUrl('https://vixtrz.github.io/painaima/?openExternalBrowser=1&ref=chat'),
    ).toBe('https://vixtrz.github.io/painaima/?openExternalBrowser=1&ref=chat');
  });

  it('builds Android Chrome intent URL with encoded clean fallback', () => {
    const intent = buildAndroidChromeIntentUrl(
      'https://vixtrz.github.io/painaima/?openExternalBrowser=1&foo=bar#top',
    );
    expect(intent).toContain('intent://vixtrz.github.io/painaima/?openExternalBrowser=1&foo=bar#top');
    expect(intent).toContain('scheme=https');
    expect(intent).toContain('package=com.android.chrome');
    expect(intent).toContain(
      `S.browser_fallback_url=${encodeURIComponent('https://vixtrz.github.io/painaima/?foo=bar#top')}`,
    );
    expect(intent.endsWith(';end')).toBe(true);
  });

  it('cleans openExternalBrowser param from share URL', () => {
    expect(
      getCleanShareUrl('https://vixtrz.github.io/painaima/?openExternalBrowser=1'),
    ).toBe('https://vixtrz.github.io/painaima/');
    expect(
      getCleanShareUrl('https://vixtrz.github.io/painaima/?ref=fb&openExternalBrowser=1#start'),
    ).toBe('https://vixtrz.github.io/painaima/?ref=fb#start');
  });
});
