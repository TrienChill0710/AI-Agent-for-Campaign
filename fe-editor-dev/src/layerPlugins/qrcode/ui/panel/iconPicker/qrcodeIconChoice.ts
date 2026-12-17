import type { UploadedPattern } from '@/hooks/artwork/editor/useArtworkPatternAssets';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { loadImageSize } from '@/lib/artwork/imageCache';
import { DEFAULT_QRCODE_ICON_COLOR } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import { QrIconKind } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { QrIcon, QrImageIcon } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import {
  createQrLibraryIcon,
  createQrUploadIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/icons';

/** One tile of the icon picker: an uploaded pattern or a vector from a shop library. */
export type QrcodeIconChoice = { key: string; name: string; src: string } & (
  | { kind: QrIconKind.UPLOAD; artworkAssetId: number }
  | { kind: QrIconKind.LIBRARY; assetId: number; isMonochrome: boolean }
);

export function fromPattern(pattern: UploadedPattern): QrcodeIconChoice {
  return {
    key: `${QrIconKind.UPLOAD}:${pattern.id}`,
    name: pattern.name,
    src: pattern.url,
    kind: QrIconKind.UPLOAD,
    artworkAssetId: pattern.id,
  };
}

export function fromLibraryChoice(choice: LibraryAssetChoice): QrcodeIconChoice {
  return {
    key: `${QrIconKind.LIBRARY}:${choice.id}`,
    name: choice.name,
    src: choice.src,
    kind: QrIconKind.LIBRARY,
    assetId: choice.id,
    isMonochrome: choice.isMonochrome === true,
  };
}

/** The picker key of the layer's icon, to highlight its tile; null for presets. */
export function qrIconChoiceKey(icon: QrIcon | null): string | null {
  if (icon?.kind === QrIconKind.UPLOAD && icon.artworkAssetId !== undefined)
    return `${QrIconKind.UPLOAD}:${icon.artworkAssetId}`;
  if (icon?.kind === QrIconKind.LIBRARY) return `${QrIconKind.LIBRARY}:${icon.assetId}`;
  return null;
}

/**
 * The layer icon for a chosen tile. Measures the file (the baker fits it) and keeps the
 * current icon colour. A chosen icon is drawn in its own colours: the panel has no tint
 * control (removed with the redesign), so tinting a vector with a colour carried over from
 * the previous icon would leave the seller no way to change it. Icons saved tinted keep it.
 */
export async function toQrIcon(
  choice: QrcodeIconChoice,
  current: QrIcon | null,
): Promise<QrImageIcon> {
  const size = await loadImageSize(choice.src).catch(() => null);
  // No guessed size: a fake 1×1 would draw a non-square image squashed into a square.
  if (!size?.width || !size.height) throw new Error('Could not read the icon image size');
  const base = {
    name: choice.name,
    src: choice.src,
    naturalWidth: size.width,
    naturalHeight: size.height,
    color: current?.color ?? DEFAULT_QRCODE_ICON_COLOR,
    opacity: current?.opacity ?? 100,
  };
  return choice.kind === QrIconKind.UPLOAD
    ? createQrUploadIcon({ ...base, tintable: false, artworkAssetId: choice.artworkAssetId })
    : createQrLibraryIcon({ ...base, tintable: false, assetId: choice.assetId });
}
