'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  type ImportElementType,
  type ImportLayerItem,
  type ImportLayerTargetId,
  UNRESOLVED_IMPORT_TARGET,
} from '@/utils/artworkImport.util';

export function useImportLayerSelection(layers: ReadonlyArray<ImportLayerItem> | null) {
  const [searchText, setSearchText] = useState('');
  const [selectedLayerIds, setSelectedLayerIds] = useState<Set<number>>(new Set());
  const [layerTargetTypes, setLayerTargetTypes] = useState<Record<number, ImportLayerTargetId>>({});

  const filteredLayers = useMemo(() => {
    if (!layers) {
      return [];
    }

    const query = searchText.trim().toLowerCase();

    if (!query) {
      return [...layers];
    }

    return layers.filter((layer) => layer.name.toLowerCase().includes(query));
  }, [layers, searchText]);

  const getLayerTargetType = useCallback(
    (layer: ImportLayerItem): ImportElementType => layerTargetTypes[layer.id] ?? layer.targetType,
    [layerTargetTypes],
  );

  const selectedLayers = useMemo(
    () => (layers ?? []).filter((layer) => selectedLayerIds.has(layer.id)),
    [layers, selectedLayerIds],
  );

  const hasUnresolvedTargetType = selectedLayers.some(
    (layer) => getLayerTargetType(layer) === UNRESOLVED_IMPORT_TARGET,
  );

  const visibleLayerIds = useMemo(() => filteredLayers.map((layer) => layer.id), [filteredLayers]);
  const areAllVisibleLayersSelected =
    visibleLayerIds.length > 0 && visibleLayerIds.every((layerId) => selectedLayerIds.has(layerId));
  const isSomeVisibleLayerSelected =
    visibleLayerIds.some((layerId) => selectedLayerIds.has(layerId)) &&
    !areAllVisibleLayersSelected;

  const handleSearchTextChange = useCallback((value: string) => {
    setSearchText(value);
  }, []);

  const handleLayerSelectionChange = useCallback((layerId: number, isSelected: boolean) => {
    setSelectedLayerIds((prev) => {
      const next = new Set(prev);

      if (isSelected) {
        next.add(layerId);
      } else {
        next.delete(layerId);
      }

      return next;
    });
  }, []);

  const handleSelectAllVisibleLayers = useCallback(
    (isSelected: boolean) => {
      setSelectedLayerIds((prev) => {
        const next = new Set(prev);

        for (const layerId of visibleLayerIds) {
          if (isSelected) {
            next.add(layerId);
          } else {
            next.delete(layerId);
          }
        }

        return next;
      });
    },
    [visibleLayerIds],
  );

  const handleLayerTargetTypeChange = useCallback((layerId: number, value: ImportLayerTargetId) => {
    setLayerTargetTypes((prev) => ({
      ...prev,
      [layerId]: value,
    }));
  }, []);

  const reset = useCallback(() => {
    setSearchText('');
    setSelectedLayerIds(new Set());
    setLayerTargetTypes({});
  }, []);

  return {
    searchText,
    filteredLayers,
    selectedLayers,
    selectedLayerIds,
    layerTargetTypes,
    selectedLayerCount: selectedLayerIds.size,
    hasUnresolvedTargetType,
    areAllVisibleLayersSelected,
    isSomeVisibleLayerSelected,
    getLayerTargetType,
    handleSearchTextChange,
    handleLayerSelectionChange,
    handleSelectAllVisibleLayers,
    handleLayerTargetTypeChange,
    reset,
  };
}
