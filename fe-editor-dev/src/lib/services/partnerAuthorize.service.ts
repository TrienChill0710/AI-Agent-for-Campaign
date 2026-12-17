import type {
  AuthorizeControllerAuthorizeData,
  AuthorizeControllerConsentData,
} from '@/lib/api/types.gen';
import { PartnerOAuth } from '@/lib/api/sdk.gen';

/** The partner request carried on `/oauth/authorize?client_id&redirect_uri&state`. */
export interface AuthorizeRequest {
  clientId: string;
  redirectUri: string;
  state: string;
}

/** What `GET /oauth/authorize` says about the request, for the consent screen. */
export interface AuthorizeInfo {
  appName: string;
  logoUrl: string | null;
  description: string | null;
  scopes: string[];
  shop: {
    id: number;
    shopDomain: string;
    /** MakeIt account email (shop owner email from Shopify); null when unknown. */
    email: string | null;
  };
  /** The Fiora peer app: shown with the Fiora copy instead of the scope list. */
  isFiora: boolean;
  /** Set when this shop is already linked to another Fiora account. */
  linkedElsewhere: { maskedEmail: string } | null;
}

export type AuthorizeResult =
  | { status: 'ready'; info: AuthorizeInfo }
  | { status: 'login_required' };

export type ConsentDecision = 'approve' | 'deny';

export const FIORA_SHOP_LINKED_ELSEWHERE = 'FIORA_SHOP_LINKED_ELSEWHERE';

type Raw = Record<string, unknown>;

const asRecord = (value: unknown): Raw | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : null;

/**
 * `AuthorizeController` runs `SnakeCaseResponseInterceptor`: the payload is
 * snake_case and not wrapped in `{ data }`, while the generated types say
 * camelCase. Read either spelling (and either shape) like the Connected apps
 * service does.
 */
const pick = (raw: Raw, camel: string, snake: string): unknown => raw[camel] ?? raw[snake];

const unwrap = (payload: unknown): Raw => {
  const record = asRecord(payload) ?? {};
  return asRecord(record.data) ?? record;
};

const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null;

const readMaskedEmail = (raw: Raw | null): string | null =>
  raw ? asText(pick(raw, 'maskedEmail', 'masked_email')) : null;

const toAuthorizeInfo = (payload: unknown): AuthorizeInfo => {
  const raw = unwrap(payload);
  const shop = asRecord(raw.shop) ?? {};
  const scopes = raw.scopes;
  const linked = asRecord(pick(raw, 'linkedElsewhere', 'linked_elsewhere'));
  const maskedEmail = readMaskedEmail(linked);

  return {
    appName: String(pick(raw, 'appName', 'app_name') ?? ''),
    logoUrl: asText(pick(raw, 'logoUrl', 'logo_url')),
    description: asText(raw.description),
    scopes: Array.isArray(scopes) ? scopes.filter((s): s is string => typeof s === 'string') : [],
    shop: {
      id: Number(shop.id),
      shopDomain: String(pick(shop, 'shopDomain', 'shop_domain') ?? ''),
      email: asText(shop.email),
    },
    isFiora: pick(raw, 'isFiora', 'is_fiora') === true,
    linkedElsewhere: maskedEmail ? { maskedEmail } : null,
  };
};

export const isLoginRequiredError = (error: unknown): boolean =>
  asRecord(error)?.error === 'login_required';

/**
 * Loads the consent screen data. A logged-out (or expired) shop gets
 * `login_required` back instead of an error; anything else the API refuses
 * (unknown client, unregistered redirect_uri, ...) is thrown.
 *
 * be-editor reads the snake_case query names itself (see its
 * `AuthorizeQueryDto`), so they are sent as such; the session interceptor
 * adds the `Authorization` header.
 */
export const fetchAuthorizeInfo = async (request: AuthorizeRequest): Promise<AuthorizeResult> => {
  const { data, error } = await PartnerOAuth.authorizeControllerAuthorize({
    query: {
      client_id: request.clientId,
      redirect_uri: request.redirectUri,
      state: request.state,
    },
  } as unknown as AuthorizeControllerAuthorizeData);

  if (error) {
    if (isLoginRequiredError(error)) return { status: 'login_required' };
    throw error;
  }

  return { status: 'ready', info: toAuthorizeInfo(data) };
};

/** Approves or denies the request; resolves to where the browser goes next. */
export const submitConsent = async (
  request: AuthorizeRequest,
  decision: ConsentDecision,
): Promise<string> => {
  const body: AuthorizeControllerConsentData['body'] = {
    clientId: request.clientId,
    redirectUri: request.redirectUri,
    state: request.state,
    decision,
  };
  const { data, error } = await PartnerOAuth.authorizeControllerConsent({ body });

  if (error) {
    throw error;
  }

  const raw = unwrap(data);
  const redirectUrl = asText(pick(raw, 'redirectUrl', 'redirect_url'));
  if (!redirectUrl) {
    throw new Error('Consent response has no redirect URL');
  }
  return redirectUrl;
};

/**
 * The consent API refused because the shop is already linked to another
 * Fiora account (be-editor: 409 `FIORA_SHOP_LINKED_ELSEWHERE`).
 */
export const isLinkedElsewhereError = (error: unknown): boolean => {
  const raw = asRecord(error);
  if (!raw) return false;

  const codes = [raw.code, raw.errorCode, raw.error_code, raw.message];
  return codes.includes(FIORA_SHOP_LINKED_ELSEWHERE) || raw.statusCode === 409;
};

/** The masked email a linked-elsewhere error carries, when it carries one. */
export const linkedElsewhereEmailOf = (error: unknown): string | null =>
  readMaskedEmail(asRecord(error));
