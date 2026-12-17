import type { NewSwatch, SwatchGradient, SwatchItem } from '@/interfaces/colorAsset.interface';
import type { ColorRecord, CreateColorItem } from '@/types/element.types';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import { withAlpha } from '@/utils/thumbnail.util';

export const SWATCH_GRADIENT_ANGLE = 90;

const toGradient = (record: ColorRecord): SwatchGradient | undefined => {
  const stops = record.gradientStops ?? [];
  if (record.fillType !== 'gradient' || stops.length < 2) return undefined;
  const first = stops[0];
  const last = stops[stops.length - 1];
  return {
    start: { color: first.hex, opacity: first.opacity },
    end: { color: last.hex, opacity: last.opacity },
  };
};

export const toSwatch = (record: ColorRecord): SwatchItem => {
  const gradient = toGradient(record);
  return {
    id: record.id,
    name: record.name,
    fillType: gradient ? 'gradient' : 'solid',
    hex: record.solidHex ?? gradient?.start.color ?? '#000000',
    opacity: record.solidOpacity ?? gradient?.start.opacity ?? 100,
    gradient,
    thumbnailUrl: record.thumbnailMedia?.fileUrl,
    thumbnailMediaId: record.thumbnailMedia?.id,
    thumbnailCrop: cropFromRecord(record),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
};

export const swatchBackground = (swatch: Pick<SwatchItem, 'hex' | 'opacity' | 'gradient'>) =>
  swatch.gradient
    ? `linear-gradient(${SWATCH_GRADIENT_ANGLE}deg, ${withAlpha(swatch.gradient.start.color, swatch.gradient.start.opacity)}, ${withAlpha(swatch.gradient.end.color, swatch.gradient.end.opacity)})`
    : withAlpha(swatch.hex, swatch.opacity ?? 100);

/** Checker periods (px) from Figma 4913:50384: ~6px squares on a card, ~12px on a large preview. */
export const SWATCH_CHECKER = 12;
export const PREVIEW_CHECKER = 24;

export const checkerboard = (period = 6) =>
  `repeating-conic-gradient(var(--background-neutral-medium) 0% 25%, var(--background-common-surface) 0% 50%) 50% / ${period}px ${period}px`;

export const swatchBackdrop = (
  swatch: Pick<SwatchItem, 'hex' | 'opacity' | 'gradient'>,
  checker?: number,
) => {
  const fill = swatchBackground(swatch);
  return `${swatch.gradient ? fill : `linear-gradient(${fill}, ${fill})`}, ${checkerboard(checker)}`;
};

export const swatchFillBody = (
  swatch: Pick<NewSwatch, 'hex' | 'opacity' | 'gradient'>,
): Pick<
  CreateColorItem,
  'fillType' | 'solidHex' | 'solidOpacity' | 'gradientType' | 'gradientAngle' | 'gradientStops'
> =>
  swatch.gradient
    ? {
        fillType: 'gradient',
        gradientType: 'linear',
        gradientAngle: SWATCH_GRADIENT_ANGLE,
        gradientStops: [
          { position: 0, hex: swatch.gradient.start.color, opacity: swatch.gradient.start.opacity },
          { position: 100, hex: swatch.gradient.end.color, opacity: swatch.gradient.end.opacity },
        ],
      }
    : { fillType: 'solid', solidHex: swatch.hex, solidOpacity: swatch.opacity };

export const applySwatchPatch = (swatch: SwatchItem, patch: Partial<SwatchItem>): SwatchItem => {
  const next = { ...swatch, ...patch };
  if (patch.fillType === 'solid' || (patch.hex !== undefined && patch.fillType === undefined)) {
    return { ...next, fillType: 'solid', gradient: undefined };
  }
  if (patch.gradient) return { ...next, fillType: 'gradient' };
  return next;
};

export const swatchThumbnailColor = (item: SwatchItem) => ({
  color: item.hex,
  opacity: item.opacity ?? 100,
  gradient: item.fillType === 'gradient' ? item.gradient : undefined,
});
