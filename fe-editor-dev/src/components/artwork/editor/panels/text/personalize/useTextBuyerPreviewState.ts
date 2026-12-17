'use client';

import { useQueries } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { groupFontRecords } from '@/components/artwork/editor/panels/text/fonts/useFontLibraryData';
import type { FontPickerItem } from '@/components/artwork/editor/panels/text/fonts/useFontPickerData';
import { normalizeHex } from '@/lib/editor/color';
import { fetchColors } from '@/lib/services/color.service';
import { fetchFonts } from '@/lib/services/font.service';
import { fetchPatterns } from '@/lib/services/pattern.service';
import { readConfigIdList } from '@makeit-pod/core/personalization/library';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { type PersonalizeTextOption, usePersonalizeTextChoices } from './usePersonalizeTextChoices';

const ITEMS_LIMIT = 20;

export const PERSONALIZE_TEXT_OPTIONS = {
  font: { enabledKey: 'personalizeFontFamily', choicesKey: 'personalizeFontCollections' },
  color: { enabledKey: 'personalizeTextColor', choicesKey: 'personalizeTextColorCollections' },
  pattern: {
    enabledKey: 'personalizeTextPattern',
    choicesKey: 'personalizeTextPatternCollections',
  },
} as const;

export interface BuyerPatternOption {
  id: number;
  name: string;
  src: string;
}

/** Collections can hold the same font family or color, which a buyer should be offered once. */
function uniqueBy<T>(items: T[], identify: (item: T) => string | number): T[] {
  const seen = new Set<string | number>();
  return items.filter((item) => {
    const key = identify(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** What a buyer is offered for one option: the items of the collections the seller ticked. */
function useOfferedItems<T>(
  option: PersonalizeTextOption,
  layer: ArtworkTextLayer,
  load: (libraryId: number, collectionId: number) => Promise<T[]>,
  identify: (item: T) => string | number,
) {
  const spec = PERSONALIZE_TEXT_OPTIONS[option];
  const config = layer.config;
  const isEnabled = config?.[spec.enabledKey] === true;
  const { choices } = usePersonalizeTextChoices(option);
  const pickedKey = readConfigIdList(config, spec.choicesKey).join(',');
  const sources = useMemo(() => {
    if (!isEnabled) return [];
    const picked = new Set(pickedKey.split(','));
    return choices.filter((choice) => picked.has(String(choice.id)));
  }, [isEnabled, choices, pickedKey]);

  const { items, isLoading } = useQueries({
    queries: sources.map(({ collection }) => ({
      queryKey: ['personalize-text-items', option, collection.libraryId, collection.id],
      queryFn: () => load(collection.libraryId, collection.id),
      staleTime: 30_000,
    })),
    combine: (results) => ({
      items: uniqueBy(
        results.flatMap((result) => result.data ?? []),
        identify,
      ),
      isLoading: results.some((result) => result.isLoading),
    }),
  });

  return { isEnabled, items, isLoading };
}

export function useTextBuyerPreviewState(layer: ArtworkTextLayer) {
  const [typedLabel, setLabel] = useState<string | null>(null);
  const label = typedLabel ?? layer.content.text;
  const [pickedFont, setPickedFont] = useState<FontPickerItem | null>(null);
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [pickedPattern, setPickedPattern] = useState<BuyerPatternOption | null>(null);

  const fonts = useOfferedItems<FontPickerItem>(
    'font',
    layer,
    async (libraryId, collectionId) =>
      groupFontRecords((await fetchFonts({ libraryId, collectionId, limit: ITEMS_LIMIT })).items),
    (font) => font.family,
  );
  const colors = useOfferedItems<string>(
    'color',
    layer,
    async (libraryId, collectionId) =>
      (await fetchColors({ libraryId, collectionId, limit: ITEMS_LIMIT })).items.flatMap(
        (color) => {
          const hex =
            color.fillType === 'solid' && color.solidHex ? normalizeHex(color.solidHex) : null;
          return hex ? [hex] : [];
        },
      ),
    (hex) => hex,
  );
  const patterns = useOfferedItems<BuyerPatternOption>(
    'pattern',
    layer,
    async (libraryId, collectionId) =>
      (await fetchPatterns({ libraryId, collectionId, limit: ITEMS_LIMIT })).items.map(
        (pattern) => ({ id: pattern.id, name: pattern.name, src: pattern.media.fileUrl }),
      ),
    (pattern) => pattern.id,
  );

  const previewLayer = useMemo<ArtworkTextLayer>(
    () => ({
      ...layer,
      content: { ...layer.content, text: label.trim() === '' ? layer.content.text : label },
      font: { ...layer.font, family: pickedFont?.family ?? layer.font.family },
      fill: pickedColor ? { ...layer.fill, color: pickedColor, colorMode: 'solid' } : layer.fill,
      pattern: pickedPattern
        ? {
            ...layer.pattern,
            enabled: true,
            style: 'custom',
            imageSrc: pickedPattern.src,
            imageName: pickedPattern.name,
            imageAssetId: null,
          }
        : layer.pattern,
    }),
    [layer, label, pickedFont, pickedColor, pickedPattern],
  );

  return {
    label,
    setLabel,
    previewLayer,
    fonts: { ...fonts, picked: pickedFont, pick: setPickedFont },
    colors: { ...colors, picked: pickedColor, pick: setPickedColor },
    patterns: { ...patterns, picked: pickedPattern, pick: setPickedPattern },
  };
}
