import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';

/** The shop's link to a Fiora account (`GET /api/fiora/connection`). */
export interface FioraConnection {
  connected: boolean;
  fioraEmail: string | null;
  connectedAt: string | null;
  /*
   * Spec P05 §4.2 / §5 / §7 — the data lives in Fiora: the same fields (same names) as Fiora's
   * `GET /api/integrations/makeit` (`link.makeitEmail`, `link.trialBonus`,
   * `link.trialBonusCredits`, `link.activeCampaigns`, `credits`), passed through by be-editor
   * with the shop's Fiora token. Not returned yet → the page hides what is missing.
   */
  /** The MakeIt account email Fiora holds for this link (left side of the link panel). */
  makeitEmail?: string | null;
  credits?: { spent: number; total: number } | null;
  trialBonus?: 'granted' | 'claimed' | null;
  trialBonusCredits?: number | null;
  activeCampaigns?: number | null;
  /** Fiora Subscription — not in Fiora's integration response yet. */
  plan?: { name: string; priceCents: number } | null;
}

interface Envelope<T> {
  data: T;
  message: string;
  timestamp: string;
}

const unwrap = <T>(result: { data?: unknown; error?: unknown }): T => {
  if (result.error) {
    throw result.error;
  }
  return (result.data as Envelope<T>).data;
};

export const fetchFioraConnection = async (): Promise<FioraConnection> =>
  unwrap<FioraConnection>(await client.get({ url: API_PATHS.fioraConnection }));

/** Starts Connect: the Fiora authorize URL to open in the popup. */
export const startFioraConnect = async (): Promise<string> =>
  unwrap<{ authorizeUrl: string }>(await client.get({ url: API_PATHS.fioraConnect })).authorizeUrl;

/** A one-time URL that opens Fiora already signed in to the linked account. */
export const launchFiora = async (): Promise<string> =>
  unwrap<{ url: string }>(await client.post({ url: API_PATHS.fioraLaunch })).url;

/** Drops the link; the backend revokes both directions. */
export const disconnectFiora = async (): Promise<void> => {
  const { error } = await client.delete({ url: API_PATHS.fioraConnection });

  if (error) {
    throw error;
  }
};
