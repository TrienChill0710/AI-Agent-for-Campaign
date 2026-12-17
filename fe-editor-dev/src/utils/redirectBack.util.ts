/** Query parameter the login page reads to send the user back after sign-in. */
export const CALLBACK_URL_PARAM = 'callbackUrl';

const PLACEHOLDER_ORIGIN = 'http://redirect-back.invalid';

/**
 * Returns `value` when it is a path inside this app (`/oauth/authorize?x=1`),
 * otherwise null. Rejects absolute URLs, protocol-relative `//host`, the
 * `/\host` form browsers read as `//host`, and anything with control
 * characters or whitespace, so a login link can never send the user off-site.
 */
export const getSafeRedirectPath = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  if (value.startsWith('//') || value.startsWith('/\\')) return null;
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what this rejects
  if (/[\u0000-\u001f\u007f\s\\]/.test(value)) return null;

  try {
    const url = new URL(value, PLACEHOLDER_ORIGIN);
    if (url.origin !== PLACEHOLDER_ORIGIN) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
};

/** `/login?callbackUrl=<path>`, or plain `/login` when the path is not safe. */
export const buildLoginUrl = (returnTo: string): string => {
  const safe = getSafeRedirectPath(returnTo);
  if (!safe) return '/login';

  const params = new URLSearchParams({ [CALLBACK_URL_PARAM]: safe });
  return `/login?${params.toString()}`;
};

/**
 * Pages the login page may send the user back to. Only the partner Authorize
 * screen (P05): every other page keeps going home after sign-in, as before.
 */
const RETURNABLE_PATHS = new Set(['/oauth/authorize']);

/** The safe, allowed `callbackUrl` of a query string (`?callbackUrl=...`), or null. */
export const readCallbackUrl = (search: string): string | null => {
  const path = getSafeRedirectPath(new URLSearchParams(search).get(CALLBACK_URL_PARAM));
  if (!path) return null;

  const { pathname } = new URL(path, PLACEHOLDER_ORIGIN);
  return RETURNABLE_PATHS.has(pathname) ? path : null;
};

/**
 * Sign in with Shopify leaves the app (Shopify admin → app install → `/callback`), so the
 * `callbackUrl` of the partner Authorize screen (spec P05 UC02 step 2) would be lost. It is kept
 * here for the round trip and read once by the callback page.
 */
const RETURN_STORAGE_KEY = 'makeit:return-after-shopify';
/** The round trip through Shopify is short — an older entry is ignored. */
const RETURN_TTL_MS = 15 * 60 * 1000;

/** Keeps `path` (only a returnable one, e.g. `/oauth/authorize?…`) for after Shopify. */
export const rememberReturnPath = (path: string): void => {
  const safe = readCallbackUrl(`?${new URLSearchParams({ [CALLBACK_URL_PARAM]: path })}`);
  if (!safe) return;
  try {
    window.localStorage.setItem(RETURN_STORAGE_KEY, JSON.stringify({ path: safe, at: Date.now() }));
  } catch {
    // Storage blocked (private mode): the flow just ends on the home page, as before.
  }
};

/** The path kept by `rememberReturnPath` (once — it is removed), when still fresh and safe. */
export const takeRememberedReturnPath = (): string | null => {
  try {
    const raw = window.localStorage.getItem(RETURN_STORAGE_KEY);
    window.localStorage.removeItem(RETURN_STORAGE_KEY);
    if (!raw) return null;
    const { path, at } = JSON.parse(raw) as { path?: unknown; at?: unknown };
    if (typeof path !== 'string' || typeof at !== 'number' || Date.now() - at > RETURN_TTL_MS) {
      return null;
    }
    return readCallbackUrl(`?${new URLSearchParams({ [CALLBACK_URL_PARAM]: path })}`);
  } catch {
    return null;
  }
};
