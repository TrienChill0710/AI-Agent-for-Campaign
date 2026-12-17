import { RecentlyUsed } from '@/lib/api/sdk.gen';

/** The server keeps this many, so one page of the largest size reads them all. */
export const MAX_RECENT_COLORS = 60;
const LIST_LIMIT = 100;
const RECORDABLE_HEX = /^#(?:[0-9A-F]{6}|[0-9A-F]{8})$/;

/** Uppercase `#RRGGBB` / `#RRGGBBAA` as the server stores it, or null for what it rejects. */
export function normalizeRecentHex(hex: string): string | null {
  const value = hex.trim().toUpperCase();
  const withHash = value.startsWith('#') ? value : `#${value}`;
  return RECORDABLE_HEX.test(withHash) ? withHash : null;
}

export async function fetchRecentColors(): Promise<string[]> {
  const { data } = await RecentlyUsed.recentlyUsedControllerListColors({
    query: { page: 1, limit: LIST_LIMIT },
    throwOnError: true,
  });
  return data.data.data.map((item) => item.hex.toUpperCase());
}

export async function saveRecentColor(hex: string): Promise<void> {
  await RecentlyUsed.recentlyUsedControllerRecordColorUse({ body: { hex }, throwOnError: true });
}
