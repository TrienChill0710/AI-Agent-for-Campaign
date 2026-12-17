'use client';

import { useRef, useState, useMemo, useCallback } from 'react';
import { useArtworkEditorActions } from '@/stores/artworkEditorStore';
import type { ArtworkSelectedLayer } from '@makeit-pod/core/artwork/model/layerKind';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { filterLayersBySearch, getLayerKind, getLayerType, type SearchMatch } from './layerUtils';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface UseLayerSearchOptions {
  layouts: ArtworkLayoutItem[];
  selectedLayers: ArtworkSelectedLayer[];
}

export interface UseLayerSearchReturn {
  searchDraft: string;
  searchActive: boolean;
  searchResults: SearchMatch[];
  handleSearchChange: (value: string) => void;
  handleSearchSubmit: (value: string) => void;
  handleSearchClose: () => void;
  handleSearchResultClick: (match: SearchMatch) => void;
}

/* ------------------------------------------------------------------ */
/*  useLayerSearch hook                                                */
/* ------------------------------------------------------------------ */

export function useLayerSearch({
  layouts,
  selectedLayers,
}: UseLayerSearchOptions): UseLayerSearchReturn {
  const { setLayerSelection, clearSelection, selectLayer } = useArtworkEditorActions();

  const [searchDraft, setSearchDraft] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [hasClickedResult, setHasClickedResult] = useState(false);
  const preSearchSelectionRef = useRef<typeof selectedLayers>([]);

  const searchActive = submittedQuery.trim().length > 0;
  const searchResults = useMemo(
    () => (searchActive ? filterLayersBySearch(layouts, submittedQuery) : []),
    [layouts, submittedQuery, searchActive],
  );

  const handleSearchClose = useCallback(() => {
    if (!hasClickedResult && preSearchSelectionRef.current.length > 0) {
      setLayerSelection(preSearchSelectionRef.current, []);
    } else {
      clearSelection();
    }
    setSearchDraft('');
    setSubmittedQuery('');
    setHasClickedResult(false);
  }, [hasClickedResult, setLayerSelection, clearSelection]);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchDraft(value);
      if (searchActive && !value.trim()) {
        handleSearchClose();
      }
    },
    [searchActive, handleSearchClose],
  );

  const handleSearchSubmit = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) return;
      if (!searchActive) {
        preSearchSelectionRef.current = [...selectedLayers];
      }
      setSubmittedQuery(trimmed);
      setHasClickedResult(false);
    },
    [searchActive, selectedLayers],
  );

  const handleSearchResultClick = useCallback(
    (match: SearchMatch) => {
      const { layoutId, layerId, layer } = match;
      const kind = getLayerType(layer) === 'BACKGROUND' ? 'object' : getLayerKind(layer);
      selectLayer(layoutId, layerId, kind);
      setHasClickedResult(true);
    },
    [selectLayer],
  );

  return {
    searchDraft,
    searchActive,
    searchResults,
    handleSearchChange,
    handleSearchSubmit,
    handleSearchClose,
    handleSearchResultClick,
  };
}
