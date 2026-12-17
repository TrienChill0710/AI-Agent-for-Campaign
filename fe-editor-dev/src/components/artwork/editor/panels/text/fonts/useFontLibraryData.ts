'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useFontList } from '@/hooks/font/useFontList';
import { useLibraries } from '@/hooks/artwork/editor/useImagePresetLibraryData';
import type { FontEntry } from '@makeit-pod/core/artwork/engines/font/types';
import type { FontRecord } from '@/types/element.types';
import type { FontPickerItem } from './useFontPickerData';

const DEFAULT_WEIGHT = 400;
const FONT_LIST_LIMIT = 100;

export function useFontLibraries() {
  const { data, isLoading } = useLibraries({ type: 'font', limit: 50 });
  return { libraries: data ?? [], isLoading };
}

export function useFontLibraryCollections(libraryId: number | null) {
  const { collections, isLoading } = useCollectionList({
    libraryId: libraryId ?? 0,
    limit: 50,
    enabled: libraryId !== null,
  });
  return { collections, isLoading };
}

/** Records of one family share a name; each file is one weight of it. */
export function groupFontRecords(records: FontRecord[]): FontPickerItem[] {
  const byFamily = new Map<string, FontEntry>();
  for (const record of records) {
    const family = record.familyName?.trim() || record.name;
    const weight = record.weightValue ?? DEFAULT_WEIGHT;
    const existing = byFamily.get(family);
    if (existing) {
      if (!existing.weights.includes(weight)) {
        existing.weights.push(weight);
        existing.faces.push({ weight, url: record.media.fileUrl });
      }
      continue;
    }
    byFamily.set(family, {
      family,
      origin: 'remote',
      category: 'other',
      isVariable: false,
      weights: [weight],
      faces: [{ weight, url: record.media.fileUrl }],
    });
  }
  return [...byFamily.values()].map((entry) => {
    entry.weights.sort((a, b) => a - b);
    return { family: entry.family, category: entry.category, weights: entry.weights, entry };
  });
}

export function useFontCollectionItems(libraryId: number | null, collectionId: number | null) {
  const { fonts, isLoading } = useFontList({
    libraryId: libraryId ?? 0,
    collectionId: collectionId ?? 0,
    limit: FONT_LIST_LIMIT,
    enabled: libraryId !== null && collectionId !== null,
  });
  const items = useMemo(() => groupFontRecords(fonts), [fonts]);
  return { items, isLoading };
}

/** Draws "Aa" in a font file that is not registered in the editor: loaded as a throwaway FontFace. */
export function useFontFaceFromUrl(url: string | undefined): string | undefined {
  const [family, setFamily] = useState<string>();

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const name = `library-font-${url}`;
    const face = new FontFace(name, `url("${url}")`);
    face
      .load()
      .then(() => {
        if (cancelled) return;
        document.fonts.add(face);
        setFamily(name);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [url]);

  return family;
}
