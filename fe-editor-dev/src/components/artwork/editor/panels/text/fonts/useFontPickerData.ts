'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type CatalogFont,
  fontsourceCatalogProvider,
} from '@/lib/artwork/textEngine/fonts/providers/fontCatalogProvider';
import type { FontCategory, FontEntry } from '@makeit-pod/core/artwork/engines/font/types';
import { syncArtworkUserFonts } from '@/hooks/artwork/editor/artworkUserFonts';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { useFontRegistryStore } from '@/stores/artwork/fontRegistryStore';

const PAGE_SIZE = 50;

export type FontPickerCategory = 'all' | 'uploaded' | FontCategory;

export type FontPickerItem = {
  family: string;
  category: FontCategory;
  weights: number[];
  entry?: FontEntry;
  catalog?: CatalogFont;
  uploaded?: boolean;
};

export function useFontPickerData({
  open,
  category = 'all',
}: {
  open: boolean;
  category?: FontPickerCategory;
}) {
  const [query, setQuery] = useState('');
  const [catalog, setCatalog] = useState<CatalogFont[]>([]);
  const [page, setPage] = useState({ key: '', count: PAGE_SIZE });
  const sentinelRef = useRef<HTMLDivElement>(null);

  const pageKey = `${category}::${query}`;
  const visibleCount = page.key === pageKey ? page.count : PAGE_SIZE;

  const entries = useFontRegistryStore((state) => state.entries);
  const artworkId = useArtworkRouteId();

  useEffect(() => {
    if (artworkId) void syncArtworkUserFonts(artworkId);
  }, [artworkId]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fontsourceCatalogProvider
        .search(query, controller.signal)
        .then(setCatalog)
        .catch(() => {
          /* offline / blocked — fall back to registry-only list */
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const allItems = useMemo<FontPickerItem[]>(() => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    const result: FontPickerItem[] = [];

    const matches = (family: string, cat: FontCategory) =>
      (category === 'all' || cat === category) && (!q || family.toLowerCase().includes(q));

    const registryEntries = Object.values(entries) as FontEntry[];
    const userEntries = registryEntries.filter((entry) => entry.origin === 'user').reverse();
    const otherEntries = registryEntries.filter((entry) => entry.origin !== 'user');

    if (category === 'uploaded') {
      return userEntries
        .filter((entry) => !q || entry.family.toLowerCase().includes(q))
        .map((entry) => ({
          family: entry.family,
          category: entry.category,
          weights: entry.weights,
          uploaded: true,
        }));
    }

    for (const entry of [...userEntries, ...otherEntries]) {
      if (!matches(entry.family, entry.category)) continue;
      seen.add(entry.family);
      result.push({
        family: entry.family,
        category: entry.category,
        weights: entry.weights,
        ...(entry.origin === 'user' ? { uploaded: true } : {}),
      });
    }

    for (const font of catalog) {
      if (seen.has(font.family)) continue;
      if (!matches(font.family, font.category)) continue;
      seen.add(font.family);
      result.push({
        family: font.family,
        category: font.category,
        weights: font.weights,
        catalog: font,
      });
    }

    return result;
  }, [entries, catalog, query, category]);

  const items = useMemo(() => allItems.slice(0, visibleCount), [allItems, visibleCount]);
  const hasMore = visibleCount < allItems.length;

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (observed) => {
        if (!observed.some((entry) => entry.isIntersecting)) return;
        setPage((prev) => ({
          key: pageKey,
          count: (prev.key === pageKey ? prev.count : PAGE_SIZE) + PAGE_SIZE,
        }));
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, pageKey]);

  return { query, setQuery, items, allItems, hasMore, sentinelRef };
}
