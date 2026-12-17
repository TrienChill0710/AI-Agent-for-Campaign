'use client';

import { useQueries } from '@tanstack/react-query';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { previewUrls } from '@/components/artwork/editor/panels/presets/shared/assetChooser/chooserChoices';
import CollectionStackThumbnail from '@/components/artwork/editor/panels/shared/personalize/CollectionStackThumbnail';
import ColorCollectionThumbnail from '@/components/artwork/editor/panels/shared/personalize/ColorCollectionThumbnail';
import { fontSampleImage } from '@/components/assets/FontSample';
import { useLibraries } from '@/hooks/artwork/editor/useImagePresetLibraryData';
import { fetchCollections } from '@/lib/services/collection.service';
import type { CollectionRecord } from '@/types/library.types';

export type PersonalizeTextOption = 'font' | 'color' | 'pattern';

export interface PersonalizeTextChoice {
  id: number;
  name: string;
  collection: CollectionRecord;
  thumbnail: React.ReactNode;
}

export interface PersonalizeTextChoices {
  /** The account has at least one collection of this kind to offer, which enables the option. */
  hasSource: boolean;
  isLoading: boolean;
  choices: PersonalizeTextChoice[];
}

const COLLECTIONS_LIMIT = 50;
const EMPTY: CollectionRecord[] = [];

function FontCollectionThumbnail({ urls }: { urls: string[] }): React.ReactElement {
  const key = urls.join('|');
  const [samples, setSamples] = useState<string[]>([]);

  useEffect(() => {
    let isLive = true;
    Promise.all(
      key
        .split('|')
        .filter(Boolean)
        .map((url) => fontSampleImage(url)),
    ).then((images) => {
      if (isLive) setSamples(images.filter((image): image is string => Boolean(image)));
    });
    return () => {
      isLive = false;
    };
  }, [key]);

  return <CollectionStackThumbnail previews={samples} />;
}

const isOffered = (option: PersonalizeTextOption, collection: CollectionRecord) =>
  option === 'color' ? (collection.colorCodes?.length ?? 0) > 0 : collection.itemsCount > 0;

function toChoice(
  option: PersonalizeTextOption,
  collection: CollectionRecord,
): PersonalizeTextChoice {
  const previews = previewUrls(collection.previewItems).slice(0, 3);
  const thumbnail =
    option === 'color' ? (
      <ColorCollectionThumbnail colors={collection.colorCodes ?? []} />
    ) : option === 'font' ? (
      <FontCollectionThumbnail urls={previews} />
    ) : (
      <CollectionStackThumbnail previews={previews} />
    );
  return { id: collection.id, name: collection.name, collection, thumbnail };
}

/** The collections of the account's font, color or pattern libraries a buyer can be offered. */
export function usePersonalizeTextChoices(option: PersonalizeTextOption): PersonalizeTextChoices {
  const libraries = useLibraries({ type: option, limit: 50 });
  const { collections, isLoading: isLoadingCollections } = useQueries({
    queries: (libraries.data ?? []).map((library) => ({
      queryKey: ['collections', 'personalize-text', library.id],
      queryFn: () => fetchCollections({ libraryId: library.id, page: 1, limit: COLLECTIONS_LIMIT }),
      staleTime: 30_000,
    })),
    combine: (results) => ({
      collections: results.flatMap((result) => result.data?.collections ?? EMPTY),
      isLoading: results.some((result) => result.isLoading),
    }),
  });

  const choices = useMemo(
    () =>
      collections
        .filter((collection) => isOffered(option, collection))
        .map((collection) => toChoice(option, collection)),
    [collections, option],
  );
  const isLoading = libraries.isLoading || isLoadingCollections;

  return { hasSource: isLoading || choices.length > 0, isLoading, choices };
}
