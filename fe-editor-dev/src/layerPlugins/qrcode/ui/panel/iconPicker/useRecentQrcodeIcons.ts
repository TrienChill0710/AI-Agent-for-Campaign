import { useRecentChoices } from '@/hooks/editor/useRecentChoices';
import type { QrcodeIconChoice } from './qrcodeIconChoice';

const STORAGE_KEY = 'makeit_recent_qrcode_icons';

const isIconChoice = (item: unknown): item is QrcodeIconChoice =>
  typeof (item as QrcodeIconChoice | null)?.key === 'string' &&
  typeof (item as QrcodeIconChoice | null)?.src === 'string';
const keyOf = (choice: QrcodeIconChoice) => choice.key;

/** Icons recently chosen in the QR icon picker (see `useRecentChoices`). */
export function useRecentQrcodeIcons() {
  return useRecentChoices(STORAGE_KEY, isIconChoice, keyOf);
}
