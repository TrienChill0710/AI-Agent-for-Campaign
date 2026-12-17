import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildLoginUrl,
  getSafeRedirectPath,
  readCallbackUrl,
  rememberReturnPath,
  takeRememberedReturnPath,
} from '@/utils/redirectBack.util';

describe('getSafeRedirectPath', () => {
  it('keeps an in-app path with its query', () => {
    const path =
      '/oauth/authorize?client_id=fiora&redirect_uri=https%3A%2F%2Ffiora.test%2Fcb&state=s1';
    expect(getSafeRedirectPath(path)).toBe(path);
  });

  it.each([
    ['absolute URL', 'https://evil.test/x'],
    ['protocol-relative', '//evil.test/x'],
    ['backslash host', '/\\evil.test/x'],
    ['backslash inside', '/foo\\bar'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['relative path', 'oauth/authorize'],
    ['tab trick', '/\t/evil.test'],
    ['newline', '/a\nb'],
    ['empty', ''],
    ['null', null],
    ['undefined', undefined],
  ])('rejects %s', (_label, value) => {
    expect(getSafeRedirectPath(value)).toBeNull();
  });
});

describe('buildLoginUrl', () => {
  it('encodes the way back into callbackUrl', () => {
    const url = buildLoginUrl('/oauth/authorize?client_id=a&state=b');
    expect(url).toBe('/login?callbackUrl=%2Foauth%2Fauthorize%3Fclient_id%3Da%26state%3Db');
    expect(readCallbackUrl(url.slice(url.indexOf('?')))).toBe(
      '/oauth/authorize?client_id=a&state=b',
    );
  });

  it('drops an unsafe way back', () => {
    expect(buildLoginUrl('//evil.test')).toBe('/login');
  });
});

describe('readCallbackUrl', () => {
  it('reads a safe callbackUrl to the Authorize screen', () => {
    expect(readCallbackUrl('?callbackUrl=%2Foauth%2Fauthorize%3Fclient_id%3Da%26state%3Db')).toBe(
      '/oauth/authorize?client_id=a&state=b',
    );
  });

  it('ignores a callbackUrl to any other page (those still go home)', () => {
    expect(readCallbackUrl('?callbackUrl=%2Fsettings%2Fintegration')).toBeNull();
    expect(readCallbackUrl('?callbackUrl=%2Foauth%2Fauthorize-other')).toBeNull();
  });

  it('ignores an off-site callbackUrl', () => {
    expect(readCallbackUrl('?callbackUrl=https%3A%2F%2Fevil.test')).toBeNull();
    expect(readCallbackUrl('?callbackUrl=%2F%2Fevil.test')).toBeNull();
  });

  it('is null without one', () => {
    expect(readCallbackUrl('')).toBeNull();
  });
});

describe('remember / take the way back through Shopify (P05 UC02 step 2)', () => {
  const PATH = '/oauth/authorize?client_id=fiora&redirect_uri=x&state=s%2B1';

  afterEach(() => {
    window.localStorage.clear();
    vi.useRealTimers();
  });

  it('keeps an Authorize path and gives it back once', () => {
    rememberReturnPath(PATH);
    expect(takeRememberedReturnPath()).toBe(PATH);
    expect(takeRememberedReturnPath()).toBeNull();
  });

  it('never keeps another page or an off-site URL', () => {
    rememberReturnPath('/settings/integration');
    expect(takeRememberedReturnPath()).toBeNull();
    rememberReturnPath('//evil.test/oauth/authorize');
    expect(takeRememberedReturnPath()).toBeNull();
  });

  it('ignores an entry older than 15 minutes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T10:00:00Z'));
    rememberReturnPath(PATH);
    vi.setSystemTime(new Date('2026-12-10T10:16:00Z'));
    expect(takeRememberedReturnPath()).toBeNull();
  });

  it('ignores a tampered entry', () => {
    window.localStorage.setItem(
      'makeit:return-after-shopify',
      JSON.stringify({ path: 'https://evil.test', at: Date.now() }),
    );
    expect(takeRememberedReturnPath()).toBeNull();
  });
});
