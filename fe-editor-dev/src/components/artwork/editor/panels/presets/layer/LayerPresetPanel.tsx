'use client';

import { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import type React from 'react';
import { DndContext } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import SearchNoResult from '../shared/SearchNoResult';
import {
  useArtworkLayoutItems,
  useArtworkEditorActions,
  useArtworkEditorLayoutState,
} from '@/stores/artworkEditorStore';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import PresetPanelHeader from '../shared/PresetPanelHeader';
import { LayerCell } from './LayerCell';
import {
  flattenAllLayers,
  getLayerId,
  getLayerKind,
  isLayerGroup,
  isLayerRestricted,
  getLayerChildren,
  getCellState,
  getLayerRank,
  getLayerType,
  navigateToLayer,
  findLayerAncestors,
  findLayerDeep,
  type LayerRank,
  type SearchMatch,
  type MaskRowVariant,
} from './layerUtils';
import { isLayerMaskGroup } from '@makeit-pod/core/artwork/layers/object/schema';
import { getLayerName } from './layerName';
import { isMaskBaseLayer, type LayerSiblings } from '@/lib/artwork/layerName';
import { toPanelLayouts, toPanelOrder } from '@/lib/artwork/layerPanelOrder';
import { useLayerThumbnailPruning } from '@/hooks/artwork/editor/useLayerThumbnail';
import { type DropIndicator, useLayerDragAndDrop } from './useLayerDragAndDrop';
import { useLayerSearch } from './useLayerSearch';

/* ------------------------------------------------------------------ */
/*  Flat item types                                                    */
/* ------------------------------------------------------------------ */

interface FlatItem {
  id: string;
  kind: 'layout' | 'layer';
  layoutId: string;
  depth: number;
  layer?: ArtworkPersistedLayer;
  layout?: ArtworkLayoutItem;
  parentGroupId: string | null;
  rank: LayerRank;
  parentRestrictionCount: number;
  /** Vị trí trong mask group (Figma): 'header' | 'child' | 'base'. */
  maskVariant?: MaskRowVariant;
}

const CANVAS_ROW_GAP = 4;

/** Số row layer con (`maskVariant === 'child'`) nằm ngay phía trên row base — nét nối kéo dài theo số lượng. */
function countMaskChildrenAbove(items: FlatItem[], index: number): number {
  let count = 0;
  for (let i = index - 1; i >= 0 && items[i]?.maskVariant === 'child'; i -= 1) count += 1;
  return count;
}

/* ------------------------------------------------------------------ */
/*  Build flat list from layouts                                       */
/* ------------------------------------------------------------------ */

function buildFlatItems(
  layouts: ArtworkLayoutItem[],
  expandedLayouts: Set<string>,
  expandedGroups: Set<string>,
): FlatItem[] {
  const items: FlatItem[] = [];

  for (const layout of layouts) {
    const layoutId = String(layout.id);
    const bgLayerId = layoutId;
    const isCanvasLayout = layout.isCanvas;
    const isLayoutExpanded = expandedLayouts.has(layoutId);
    const hasLayoutChildren = (layout.layers ?? []).length > 0;

    const layoutRestrictionCount = (layout.locked ? 1 : 0) + (layout.hidden ? 1 : 0);

    if (!isCanvasLayout) {
      items.push({
        id: bgLayerId,
        kind: 'layout',
        layoutId,
        depth: 0,
        layout,
        parentGroupId: null,
        rank: getLayerRank(0, isLayoutExpanded, hasLayoutChildren, false),
        parentRestrictionCount: 0,
      });
    }

    const startDepth = isCanvasLayout ? 0 : 1;
    const shouldExpand = isCanvasLayout || isLayoutExpanded;

    if (!shouldExpand) continue;

    const flattenLayers = (
      layers: ArtworkPersistedLayer[],
      depth: number,
      parentGroupId: string | null,
      parentRestrictionCount: number,
      parentIsMaskGroup = false,
    ) => {
      const orderedLayers = toPanelOrder(layers, parentIsMaskGroup);
      for (let i = 0; i < orderedLayers.length; i++) {
        const layer = orderedLayers[i];
        const layerId = getLayerId(layer);
        const isGroup = isLayerGroup(layer);
        const isMaskGroup = parentIsMaskGroup ? false : isGroup && isLayerMaskGroup(layer);
        const isLast = i === orderedLayers.length - 1;
        const isExpanded = expandedGroups.has(layerId);
        const hasChildren = isGroup && getLayerChildren(layer).length > 0;

        // Figma: mask header & mask layer đứng riêng (bo đủ 8px), child giữa không bo
        const rank: LayerRank = parentIsMaskGroup
          ? isLast
            ? 'single'
            : 'secondary'
          : isMaskGroup
            ? 'single'
            : getLayerRank(depth, isExpanded, hasChildren, isLast);

        items.push({
          id: layerId,
          kind: 'layer',
          layoutId,
          depth,
          layer,
          parentGroupId,
          rank,
          parentRestrictionCount,
          // Mask group: header là chính group; children của nó là 'child'/'base' (mask layer ở đáy)
          maskVariant: parentIsMaskGroup
            ? isLast
              ? 'base'
              : 'child'
            : isMaskGroup
              ? 'header'
              : undefined,
        });

        if (isGroup && expandedGroups.has(layerId)) {
          const groupRestrictions =
            (isLayerRestricted(layer, 'locked') ? 1 : 0) +
            (isLayerRestricted(layer, 'hidden') ? 1 : 0);
          flattenLayers(
            getLayerChildren(layer),
            depth + 1,
            layerId,
            parentRestrictionCount + groupRestrictions,
            isMaskGroup,
          );
        }
      }
    };

    flattenLayers(layout.layers ?? [], startDepth, null, layoutRestrictionCount);
  }

  return items;
}

/* ------------------------------------------------------------------ */
/*  SortableLayerRow — individual sortable layer cell                  */
/* ------------------------------------------------------------------ */

function SortableLayerRow({
  item,
  boardLayers,
  isSelected,
  isHovered,
  isParentSelected,
  isDropTarget,
  isGroupDropTarget,
  onSelect,
  onRename,
  onToggleExpand,
  onToggleLock,
  onToggleVisibility,
  onHover,
  onHoverEnd,
  isExpanded,
  hasChildren,
  showMaskConnector = false,
  connectorChildCount,
  connectorRowGap,
}: {
  item: FlatItem;
  boardLayers: LayerSiblings;
  isSelected: boolean;
  isHovered: boolean;
  isParentSelected: boolean;
  isDropTarget: boolean;
  isGroupDropTarget: boolean;
  onSelect: (id: string, e: React.MouseEvent) => void;
  onRename: (id: string, newName: string) => void;
  onToggleExpand: (id: string) => void;
  onToggleLock: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onHover: (id: string) => void;
  onHoverEnd: () => void;
  isExpanded: boolean;
  hasChildren: boolean;
  showMaskConnector?: boolean;
  /** Số layer con phía trên row base — nét nối kéo dài theo số lượng. */
  connectorChildCount?: number;
  connectorRowGap?: number;
}) {
  const layer = item.layer;
  const isLayerLocked = layer ? isLayerRestricted(layer, 'locked') : false;
  const isLayerHidden = layer ? isLayerRestricted(layer, 'hidden') : false;
  const isActive = isParentSelected && !isSelected;
  // R-L23: mask layer gốc (đáy group) không kéo được — cố định biên dạng khuôn
  const isMaskBaseRow = item.maskVariant === 'base';

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: isLayerLocked || isMaskBaseRow,
  });

  if (!layer) return null;

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 100 : undefined,
    position: 'relative' as const,
  };

  const isMaskBase = isMaskBaseRow || isMaskBaseLayer(layer, boardLayers);

  return (
    <div ref={setNodeRef} style={style}>
      <LayerCell
        id={item.id}
        name={getLayerName(layer, boardLayers)}
        layer={layer}
        iconKind={isMaskBase ? 'mask' : undefined}
        state={
          isGroupDropTarget
            ? 'groupDropTarget'
            : isDropTarget
              ? 'dropTarget'
              : getCellState({ isSelected, isHovered, isActive })
        }
        isVisible={!isLayerHidden}
        isLocked={isLayerLocked}
        rank={item.rank}
        showChevron={hasChildren}
        isExpanded={isExpanded}
        onToggleExpand={() => onToggleExpand(item.id)}
        depth={item.depth}
        parentRestrictionCount={item.parentRestrictionCount}
        showMaskConnector={showMaskConnector}
        maskConnectorChildCount={connectorChildCount}
        maskConnectorRowGap={connectorRowGap}
        isMaskChild={item.maskVariant === 'child' || isMaskBaseRow}
        onSelect={onSelect}
        onRename={isMaskBase ? undefined : onRename}
        onToggleVisibility={() => onToggleVisibility(item.id)}
        onToggleLock={() => onToggleLock(item.id)}
        dragHandleListeners={listeners}
        dragHandleAttributes={attributes}
        onHover={onHover}
        onHoverEnd={onHoverEnd}
        isDragging={isDragging}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  LayerPresetPanel — main panel with flat rendering                  */
/* ------------------------------------------------------------------ */

export default function LayerPresetPanel({ onClose }: { onClose: () => void }): React.ReactElement {
  const layouts = useArtworkLayoutItems();
  const {
    selectedLayers,
    selectedLayoutIds,
    primarySelectedLayerId,
    activeLayoutId,
    hoveredLayerId,
  } = useArtworkEditorLayoutState();
  const {
    setLayerSelection,
    selectLayer,
    appendLayerSelection,
    clearSelection,
    setSelectedLayoutIds,
    renameLayout,
    renameLayer,
    setHoveredLayerId,
    toggleLayerLocked,
    toggleLayoutsLocked,
    toggleLayerHidden,
    toggleLayoutsHidden,
  } = useArtworkEditorActions();
  const lastClickedLayerRef = useRef<string | null>(null);
  useLayerThumbnailPruning(layouts);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [_dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);

  const allLayers = flattenAllLayers(layouts);

  const layerLayoutMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of allLayers) {
      map.set(entry.layerId, entry.layoutId);
    }
    return map;
  }, [allLayers]);

  const [expandedLayouts, setExpandedLayouts] = useState<Set<string>>(
    () => new Set(layouts.filter((l) => !l.isCanvas).map((l) => String(l.id))),
  );
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const {
    searchDraft,
    searchActive,
    searchResults,
    handleSearchChange,
    handleSearchSubmit,
    handleSearchResultClick: baseHandleSearchResultClick,
  } = useLayerSearch({ layouts, selectedLayers });

  const handleSearchResultClick = useCallback(
    (match: SearchMatch) => {
      baseHandleSearchResultClick(match);
      // Group là parent như layout: mở layout + toàn bộ ancestor groups để layer hiện trong panel
      setExpandedLayouts((prev) => {
        if (prev.has(match.layoutId)) return prev;
        const next = new Set(prev);
        next.add(match.layoutId);
        return next;
      });
      const ancestors = findLayerAncestors(match.layout.layers ?? [], match.layerId);
      if (ancestors && ancestors.length > 0) {
        setExpandedGroups((prev) => {
          const next = new Set(prev);
          let changed = false;
          for (const ancestorId of ancestors) {
            if (!next.has(ancestorId)) {
              next.add(ancestorId);
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }
      navigateToLayer(match.layout, match.layer);
    },
    [baseHandleSearchResultClick],
  );

  const toggleLayoutExpand = useCallback(
    (layoutId: string) => {
      const layout = layouts.find((l) => String(l.id) === layoutId);
      if (layout?.isCanvas) return;

      const isCurrentlyExpanded = expandedLayouts.has(layoutId);
      if (isCurrentlyExpanded) {
        if (layout) {
          const descendantIds: string[] = [];
          const traverse = (layers: ArtworkPersistedLayer[]) => {
            for (const layer of layers) {
              descendantIds.push(getLayerId(layer));
              if (isLayerGroup(layer)) traverse(getLayerChildren(layer));
            }
          };
          traverse(layout.layers ?? []);
          const hasSelectedDescendant = descendantIds.some((id) =>
            selectedLayers.some((sl) => sl.id === id),
          );
          if (hasSelectedDescendant) clearSelection();
        }
      }
      setExpandedLayouts((prev) => {
        const next = new Set(prev);
        if (next.has(layoutId)) next.delete(layoutId);
        else next.add(layoutId);
        return next;
      });
    },
    [expandedLayouts, layouts, selectedLayers, clearSelection],
  );

  const toggleGroupExpand = useCallback(
    (layerId: string) => {
      const isCurrentlyExpanded = expandedGroups.has(layerId);
      if (isCurrentlyExpanded) {
        const descendantIds: string[] = [];
        for (const layout of layouts) {
          const found = findLayerDeep(layout.layers ?? [], layerId);
          if (found && isLayerGroup(found.layer)) {
            const traverse = (children: ArtworkPersistedLayer[]) => {
              for (const child of children) {
                descendantIds.push(getLayerId(child));
                if (isLayerGroup(child)) traverse(getLayerChildren(child));
              }
            };
            traverse(getLayerChildren(found.layer));
            break;
          }
        }
        const hasSelectedDescendant = descendantIds.some((id) =>
          selectedLayers.some((sl) => sl.id === id),
        );
        if (hasSelectedDescendant) clearSelection();
      }
      setExpandedGroups((prev) => {
        const next = new Set(prev);
        if (next.has(layerId)) next.delete(layerId);
        else next.add(layerId);
        return next;
      });
    },
    [expandedGroups, layouts, selectedLayers, clearSelection],
  );

  const selectedLayerKey = selectedLayers.map((layer) => layer.id).join('|');
  const revealRef = useRef({ layouts, layerLayoutMap });
  const revealedKeyRef = useRef('');
  revealRef.current = { layouts, layerLayoutMap };
  useEffect(() => {
    if (!selectedLayerKey) return;
    const { layouts: currentLayouts, layerLayoutMap: currentMap } = revealRef.current;
    const layoutIds = new Set<string>();
    const groupIds = new Set<string>();
    for (const layerId of selectedLayerKey.split('|')) {
      const layoutId = currentMap.get(layerId);
      if (!layoutId || layoutId === layerId) continue;
      layoutIds.add(layoutId);
      const layout = currentLayouts.find((item) => String(item.id) === layoutId);
      for (const groupId of findLayerAncestors(layout?.layers ?? [], layerId) ?? []) {
        groupIds.add(groupId);
      }
    }
    const withAll = (ids: Set<string>) => (prev: Set<string>) =>
      [...ids].every((id) => prev.has(id)) ? prev : new Set([...prev, ...ids]);
    setExpandedLayouts(withAll(layoutIds));
    setExpandedGroups(withAll(groupIds));
  }, [selectedLayerKey]);

  const flatItems = useMemo(
    () => buildFlatItems(layouts, expandedLayouts, expandedGroups),
    [layouts, expandedLayouts, expandedGroups],
  );

  useEffect(() => {
    if (revealedKeyRef.current === selectedLayerKey) return;
    const revealId = selectedLayerKey.split('|').at(-1);
    if (!revealId) {
      revealedKeyRef.current = selectedLayerKey;
      return;
    }
    if (!flatItems.some((item) => item.id === revealId)) return;
    const row = scrollContainerRef.current?.querySelector(
      `[data-layer-row][data-id="${window.CSS.escape(revealId)}"]`,
    );
    if (!row) return;
    revealedKeyRef.current = selectedLayerKey;
    row.scrollIntoView({ block: 'nearest' });
  }, [flatItems, selectedLayerKey]);

  // Map child -> direct parent group id (null for root). Dùng để suy ra active khi ancestor group được chọn.
  const parentGroupMap = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const layout of layouts) {
      const traverse = (layers: ArtworkPersistedLayer[], parentId: string | null) => {
        for (const layer of layers) {
          const id = getLayerId(layer);
          map.set(id, parentId);
          if (isLayerGroup(layer)) traverse(getLayerChildren(layer), id);
        }
      };
      traverse(layout.layers ?? [], null);
    }
    return map;
  }, [layouts]);

  const handleRangeSelect = useCallback(
    (layerId: string, isShift: boolean) => {
      if (isShift && lastClickedLayerRef.current) {
        // Group cũng là cha có nhiều con ⇒ range phải đi theo thứ tự hiển thị thực tế (flatItems visible)
        const visibleIds = flatItems.map((item) => item.id);
        const lastIndex = visibleIds.indexOf(lastClickedLayerRef.current);
        const currentIndex = visibleIds.indexOf(layerId);
        if (lastIndex !== -1 && currentIndex !== -1) {
          const start = Math.min(lastIndex, currentIndex);
          const end = Math.max(lastIndex, currentIndex);
          const slice = flatItems.slice(start, end + 1);
          const rangeLayers = slice.map((item) => {
            const rawLayer =
              item.layer ??
              ({ id: item.id, type: 'BACKGROUND' } as unknown as ArtworkPersistedLayer);
            return { id: item.id, mode: getLayerKind(rawLayer) };
          });
          const layoutIds = [...new Set(slice.map((item) => item.layoutId))];
          setLayerSelection(rangeLayers, layoutIds);
        }
      }
      lastClickedLayerRef.current = layerId;
    },
    [flatItems, setLayerSelection],
  );

  // Shared single/multi/range select for tree rows (canvas + layout groups).
  const handleTreeLayerSelect = useCallback(
    (
      targetLayout: ArtworkLayoutItem,
      layoutId: string,
      layerId: string,
      layer: ArtworkPersistedLayer,
      e: React.MouseEvent,
    ) => {
      if (e.shiftKey) {
        handleRangeSelect(layerId, true);
      } else if (e.metaKey || e.ctrlKey) {
        appendLayerSelection(layoutId, layerId, getLayerKind(layer));
      } else {
        selectLayer(layoutId, layerId, getLayerKind(layer));
        handleRangeSelect(layerId, false);
        if (!isLayerRestricted(layer, 'locked')) {
          navigateToLayer(targetLayout, layer);
        }
      }
    },
    [appendLayerSelection, handleRangeSelect, selectLayer],
  );

  const panelLayouts = useMemo(() => toPanelLayouts(layouts), [layouts]);

  // --- Drag & drop ---
  const handleExpandGroup = useCallback((groupId: string) => {
    setExpandedGroups((prev) => {
      if (prev.has(groupId)) return prev;
      const next = new Set(prev);
      next.add(groupId);
      return next;
    });
  }, []);

  const {
    sensors,
    sameLayoutCollisionDetection,
    handleDragStart,
    handleDragMove,
    handleDragOver,
    handleDragEnd,
  } = useLayerDragAndDrop({
    layouts: panelLayouts,
    layerLayoutMap,
    scrollContainerRef,
    setDropIndicator,
    onExpandGroup: handleExpandGroup,
  });

  // Group flatItems by layout for separate SortableContexts
  // Also handle canvas layout layers (depth 0, no layout header)
  const { layoutGroups, canvasLayers } = useMemo(() => {
    const groups: { layout: (typeof flatItems)[number]; layers: FlatItem[] }[] = [];
    const canvas: FlatItem[] = [];
    let current: { layout: (typeof flatItems)[number]; layers: FlatItem[] } | null = null;

    for (const item of flatItems) {
      if (item.kind === 'layout') {
        current = { layout: item, layers: [] };
        groups.push(current);
      } else if (item.depth === 0) {
        // Canvas layout layers appear at depth 0 without a layout header
        canvas.push(item);
      } else if (current) {
        current.layers.push(item);
      }
    }
    return { layoutGroups: groups, canvasLayers: canvas };
  }, [flatItems]);

  const canvasLayoutId = useMemo(() => {
    const canvasLayout = layouts.find((l) => l.isCanvas);
    return canvasLayout ? String(canvasLayout.id) : '__canvas__';
  }, [layouts]);

  const layoutSortableIdsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const group of layoutGroups) {
      map.set(
        group.layout.layoutId,
        group.layers.map((l) => l.id),
      );
    }
    // Canvas layers are sortable together under the canvas layout's real id —
    // a persisted canvas carries a server-numeric id ('__canvas__' is only the
    // in-memory id of a fresh editor).
    if (canvasLayers.length > 0) {
      map.set(
        canvasLayoutId,
        canvasLayers.map((l) => l.id),
      );
    }
    return map;
  }, [layoutGroups, canvasLayers, canvasLayoutId]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={sameLayoutCollisionDetection}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <section
        className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
        data-panel
        aria-label='Item layer'
      >
        <PresetPanelHeader
          title='Layer'
          onClose={onClose}
          showSearch
          searchValue={searchDraft}
          onSearchChange={handleSearchChange}
          onSearchSubmit={handleSearchSubmit}
        />

        <div
          ref={scrollContainerRef}
          className='relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5'
        >
          {searchActive ? (
            searchResults.length === 0 ? (
              <SearchNoResult text='No layers found' />
            ) : (
              <div className='flex flex-col gap-1'>
                {searchResults.map((match) => {
                  const { layerId, layer, layoutId, layout, isMaskBase } = match;
                  const isSelected = selectedLayers.some((l) => l.id === layerId);
                  const isHovered = layerId === hoveredLayerId;
                  const isLayerLocked = isLayerRestricted(layer, 'locked');
                  const isLayerHidden = isLayerRestricted(layer, 'hidden');

                  return (
                    <div key={`${layoutId}-${layerId}`}>
                      <LayerCell
                        id={layerId}
                        name={getLayerName(layer, layout.layers)}
                        layer={layer}
                        iconKind={isMaskBase ? 'mask' : undefined}
                        state={getCellState({ isSelected, isHovered })}
                        isVisible={!isLayerHidden}
                        isLocked={isLayerLocked}
                        rank='single'
                        showChevron={false}
                        isExpanded={false}
                        onSelect={(_id, _e) => handleSearchResultClick(match)}
                        onRename={
                          isMaskBase
                            ? undefined
                            : getLayerType(layer) !== 'BACKGROUND'
                              ? (id, newName) => renameLayer(layoutId, id, newName)
                              : layout.isCanvas
                                ? undefined
                                : (_id, newName) => renameLayout(layoutId, newName)
                        }
                        onToggleVisibility={() => toggleLayerHidden(layoutId, layerId)}
                        onToggleLock={() => toggleLayerLocked(layoutId, layerId)}
                        onHover={() => setHoveredLayerId(layerId)}
                        onHoverEnd={() => setHoveredLayerId(null)}
                      />
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className='flex flex-col gap-1'>
              {canvasLayers.length > 0 && (
                <SortableContext
                  items={layoutSortableIdsMap.get(canvasLayoutId) ?? []}
                  strategy={verticalListSortingStrategy}
                >
                  <div className='flex flex-col gap-1'>
                    {canvasLayers.map((item, itemIndex) => {
                      const layerId = item.id;
                      const layer = item.layer;
                      if (!layer) return null;

                      const isSelected = selectedLayers.some((l) => l.id === layerId);
                      const isHovered = layerId === hoveredLayerId;
                      const isGroup = isLayerGroup(layer);
                      const hasGroupChildren = isGroup && getLayerChildren(layer).length > 0;
                      const isGroupExpanded = expandedGroups.has(layerId);
                      const isParentSelected = (() => {
                        let cur: string | null = item.parentGroupId;
                        const visited = new Set<string>();
                        while (cur && !visited.has(cur)) {
                          visited.add(cur);
                          if (selectedLayers.some((sl) => sl.id === cur)) return true;
                          cur = parentGroupMap.get(cur) ?? null;
                        }
                        return false;
                      })();

                      return (
                        <SortableLayerRow
                          key={item.id}
                          item={item}
                          boardLayers={layouts.find((l) => String(l.id) === item.layoutId)?.layers}
                          // US-12H: base row hiện diện ⟺ mask group đang expand; vẽ connector
                          // kể cả khi stack rỗng (0 child) để luôn có nhánh nối lên header.
                          showMaskConnector={item.maskVariant === 'base'}
                          connectorChildCount={
                            item.maskVariant === 'base'
                              ? countMaskChildrenAbove(canvasLayers, itemIndex)
                              : undefined
                          }
                          connectorRowGap={CANVAS_ROW_GAP}
                          isSelected={isSelected}
                          isHovered={isHovered}
                          isParentSelected={isParentSelected}
                          isDropTarget={_dropIndicator?.targetId === layerId}
                          isGroupDropTarget={_dropIndicator?.highlightGroupId === layerId}
                          onSelect={(id, e) => {
                            const targetLayout = layouts.find(
                              (l) => String(l.id) === item.layoutId,
                            );
                            if (targetLayout) {
                              handleTreeLayerSelect(targetLayout, item.layoutId, id, layer, e);
                            }
                          }}
                          onRename={(id, newName) => renameLayer(item.layoutId, id, newName)}
                          onToggleExpand={toggleGroupExpand}
                          onToggleLock={(id) => toggleLayerLocked(item.layoutId, id)}
                          onToggleVisibility={(id) => toggleLayerHidden(item.layoutId, id)}
                          onHover={() => setHoveredLayerId(layerId)}
                          onHoverEnd={() => setHoveredLayerId(null)}
                          isExpanded={isGroupExpanded}
                          hasChildren={hasGroupChildren}
                        />
                      );
                    })}
                  </div>
                </SortableContext>
              )}
              {layoutGroups.map((group) => {
                const layout = group.layout.layout;
                if (!layout) return null;
                const layoutId = group.layout.layoutId;
                const bgLayerId = group.layout.id;
                const isLayoutSelected =
                  selectedLayers.some((l) => l.id === bgLayerId || l.id === layoutId) ||
                  (selectedLayers.length === 0 && selectedLayoutIds.includes(layoutId));
                const isLayoutActive =
                  isLayoutSelected || (activeLayoutId === layoutId && !primarySelectedLayerId);
                const isLayoutHovered = hoveredLayerId === bgLayerId || hoveredLayerId === layoutId;
                const childLayers = layout.layers ?? [];
                const hasChildren = childLayers.length > 0;
                const isExpanded = expandedLayouts.has(layoutId);
                const layoutSortableIds = layoutSortableIdsMap.get(layoutId) ?? [];

                const handleLayoutSelect = (_id: string, e: React.MouseEvent) => {
                  if (e.shiftKey) {
                    handleRangeSelect(bgLayerId, true);
                  } else if ((e.metaKey || e.ctrlKey) && selectedLayers.length === 0) {
                    const nextLayoutIds = selectedLayoutIds.includes(layoutId)
                      ? selectedLayoutIds.filter((id) => id !== layoutId)
                      : [...selectedLayoutIds, layoutId];
                    setSelectedLayoutIds(nextLayoutIds, nextLayoutIds.at(-1));
                  } else if (e.metaKey || e.ctrlKey) {
                    const syntheticLayer = {
                      id: bgLayerId,
                      type: 'BACKGROUND',
                    } as unknown as ArtworkPersistedLayer;
                    appendLayerSelection(layoutId, bgLayerId, getLayerKind(syntheticLayer));
                  } else {
                    const syntheticLayer = {
                      id: bgLayerId,
                      type: 'BACKGROUND',
                    } as unknown as ArtworkPersistedLayer;
                    setSelectedLayoutIds([layoutId], layoutId);
                    handleRangeSelect(bgLayerId, false);
                    // US-12C: locked layout select → row selected only, no canvas navigate.
                    if (!layout.locked) {
                      navigateToLayer(layout, syntheticLayer);
                    }
                  }
                };

                return (
                  <div key={group.layout.id}>
                    <LayerCell
                      id={bgLayerId}
                      name={layout.name}
                      iconKind='layout'
                      state={getCellState({
                        isSelected: isLayoutActive,
                        isHovered: isLayoutHovered,
                      })}
                      isVisible={!layout.hidden}
                      isLocked={layout.locked}
                      rank={getLayerRank(0, isExpanded, hasChildren, false)}
                      showChevron={hasChildren}
                      isExpanded={isExpanded}
                      onToggleExpand={() => toggleLayoutExpand(layoutId)}
                      onSelect={handleLayoutSelect}
                      onRename={
                        layout.isCanvas
                          ? undefined
                          : (_id, newName) => renameLayout(layoutId, newName)
                      }
                      onToggleVisibility={() => toggleLayoutsHidden([layoutId])}
                      onToggleLock={() => toggleLayoutsLocked([layoutId])}
                      onHover={() => setHoveredLayerId(bgLayerId)}
                      onHoverEnd={() => setHoveredLayerId(null)}
                    />

                    <SortableContext
                      items={layoutSortableIds}
                      strategy={verticalListSortingStrategy}
                    >
                      {group.layers.map((item, itemIndex) => {
                        const layerId = item.id;
                        const layer = item.layer;
                        if (!layer) return null;

                        const isSelected = selectedLayers.some((l) => l.id === layerId);
                        const isHovered = layerId === hoveredLayerId;
                        const isGroup = isLayerGroup(layer);
                        const hasGroupChildren = isGroup && getLayerChildren(layer).length > 0;
                        const isGroupExpanded = expandedGroups.has(layerId);
                        const isParentSelected = (() => {
                          if (isLayoutSelected) return true;
                          let cur: string | null = item.parentGroupId;
                          const visited = new Set<string>();
                          while (cur && !visited.has(cur)) {
                            visited.add(cur);
                            if (selectedLayers.some((sl) => sl.id === cur)) return true;
                            cur = parentGroupMap.get(cur) ?? null;
                          }
                          return false;
                        })();

                        return (
                          <SortableLayerRow
                            key={item.id}
                            item={item}
                            boardLayers={layout.layers}
                            // US-12H: base row hiện diện ⟺ mask group đang expand; vẽ connector
                            // kể cả khi stack rỗng (0 child) để luôn có nhánh nối lên header.
                            showMaskConnector={item.maskVariant === 'base'}
                            connectorChildCount={
                              item.maskVariant === 'base'
                                ? countMaskChildrenAbove(group.layers, itemIndex)
                                : undefined
                            }
                            isSelected={isSelected}
                            isHovered={isHovered}
                            isParentSelected={isParentSelected}
                            isDropTarget={_dropIndicator?.targetId === layerId}
                            isGroupDropTarget={_dropIndicator?.highlightGroupId === layerId}
                            onSelect={(id, e) =>
                              handleTreeLayerSelect(layout, item.layoutId, id, layer, e)
                            }
                            onRename={(id, newName) => renameLayer(item.layoutId, id, newName)}
                            onToggleExpand={toggleGroupExpand}
                            onToggleLock={(id) => toggleLayerLocked(item.layoutId, id)}
                            onToggleVisibility={(id) => toggleLayerHidden(item.layoutId, id)}
                            onHover={() => setHoveredLayerId(layerId)}
                            onHoverEnd={() => setHoveredLayerId(null)}
                            isExpanded={isGroupExpanded}
                            hasChildren={hasGroupChildren}
                          />
                        );
                      })}
                    </SortableContext>
                  </div>
                );
              })}
              {flatItems.length === 0 && (
                <p className='t12-medium text-center text-(--content-neutral-light)'>
                  No layers yet
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </DndContext>
  );
}
