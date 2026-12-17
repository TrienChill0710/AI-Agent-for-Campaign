export const CANVA_OAUTH_CALLBACK_PATH = '/integrations/canva/callback';
export const CANVA_OAUTH_MESSAGE_TYPE = 'canva-oauth';

export type CanvaOauthStatus = 'success' | 'error';

export interface CanvaOauthMessage {
  type: typeof CANVA_OAUTH_MESSAGE_TYPE;
  status: CanvaOauthStatus;
  message?: string;
}

export const isCanvaOauthMessage = (data: unknown): data is CanvaOauthMessage =>
  typeof data === 'object' &&
  data !== null &&
  (data as { type?: unknown }).type === CANVA_OAUTH_MESSAGE_TYPE &&
  ((data as { status?: unknown }).status === 'success' ||
    (data as { status?: unknown }).status === 'error');

export const getCanvaRedirectOrigin = () => {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    return new URL(appUrl || window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
};
