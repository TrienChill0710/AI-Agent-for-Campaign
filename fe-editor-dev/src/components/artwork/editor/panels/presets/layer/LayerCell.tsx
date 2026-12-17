'use client';

import { memo, useState, useRef } from 'react';
import type React from 'react';
import { ChevronRight, Component, Eye, EyeOff, Lock, LockOpen } from 'lucide-react';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import type { DraggableSyntheticListeners, DraggableAttributes } from '@dnd-kit/core';
import { LayerThumbnail } from './LayerThumbnail';
import type { LayerTypeIconKind } from './layerTypeIcons';
import { rankRadius, type CellState, type LayerRank } from './layerUtils';
import MaskTreeConnector from './MaskTreeConnector';
import { showTitleWhenTruncated } from '@/utils/truncatedTitle.util';

/* ------------------------------------------------------------------ */
/*  LayerCell — matches Figma layer-cell-single                        */
/* ------------------------------------------------------------------ */

export interface LayerCellProps {
  id: string;
  name: string;
  layer?: ArtworkPersistedLayer;
  iconKind?: LayerTypeIconKind;
  state?: CellState;
  isVisible: boolean;
  isLocked: boolean;
  rank: LayerRank;
  showChevron?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  depth?: number;
  isDragging?: boolean;
  dragHandleListeners?: DraggableSyntheticListeners;
  dragHandleAttributes?: DraggableAttributes;
  onSelect: (id: string, e: React.MouseEvent) => void;
  onRename?: (id: string, newName: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onContextMenu?: (id: string, e: React.MouseEvent) => void;
  onHover?: (id: string) => void;
  onHoverEnd?: () => void;
  /** Number of parent restriction types (lock=1, hide=1, both=2). Shows dots when > 0. */
  parentRestrictionCount?: number;
  /** Row "Mask layer" (base) của mask group — hiển thị nét nối (MaskTreeConnector) xuất phát từ nó, vươn lên trên (Figma). */
  showMaskConnector?: boolean;
  maskConnectorChildCount?: number;
  maskConnectorRowGap?: number;
  isMaskChild?: boolean;
}

const DEPTH_INDENT = 28;
const MASK_CHILD_INDENT = 16;
const NAME_MAX_LENGTH = 100;

export const LayerCell = memo(function LayerCell({
  id,
  name,
  layer,
  iconKind,
  state = 'default',
  isVisible,
  isLocked,
  rank,
  showChevron = false,
  isExpanded = false,
  onToggleExpand,
  depth = 0,
  isDragging = false,
  dragHandleListeners,
  dragHandleAttributes,
  onSelect,
  onRename,
  onToggleVisibility,
  onToggleLock,
  onContextMenu,
  onHover,
  onHoverEnd,
  parentRestrictionCount = 0,
  showMaskConnector = false,
  maskConnectorChildCount,
  maskConnectorRowGap,
  isMaskChild = false,
}: LayerCellProps) {
  const [editing, setEditing] = useState(false);
  const prefill = name.slice(0, NAME_MAX_LENGTH);
  const [draft, setDraft] = useState(prefill);
  const inputRef = useRef<HTMLInputElement>(null);
  const isCommitted = useRef(false);

  const commitRename = () => {
    if (isCommitted.current) return;
    isCommitted.current = true;
    const trimmed = draft.trim();
    if (trimmed && trimmed !== name && trimmed !== prefill.trim()) onRename?.(id, trimmed);
    setEditing(false);
  };

  const baseClasses =
    'group/cell relative flex h-10 items-center gap-1 px-2 py-1 cursor-pointer transition-colors';
  const rankClasses = isDragging ? rankRadius.single : rankRadius[rank];
  const indent = DEPTH_INDENT * depth + (isMaskChild ? MASK_CHILD_INDENT : 0);
  const indentStyle = indent > 0 ? { paddingLeft: `${indent}px` } : undefined;

  const bgClasses =
    state === 'groupDropTarget'
      ? 'bg-(--background-common-surface) inset-ring-2 inset-ring-(--content-info-default)'
      : state === 'dropTarget'
        ? 'bg-(--background-common-surface) inset-ring-[1.5px] inset-ring-(--content-info-default)' // design-allow-arbitrary: 1.5px outline for dropTarget state per Figma spec
        : state === 'selected' ||
            state === 'selectedHover' ||
            state === 'activeHover' ||
            state === 'hovered'
          ? 'bg-(--background-neutral-medium)'
          : state === 'active'
            ? 'bg-(--background-neutral-light)'
            : 'bg-(--background-common-surface) hover:bg-(--background-neutral-light)';

  const cellClassName = `${baseClasses} ${rankClasses} ${bgClasses} ${
    showMaskConnector ? 'z-10' : ''
  }`;
  const showActions = state === 'selectedHover' || state === 'hovered' || state === 'activeHover';
  const isShared = isSharedLayer(layer);

  return (
    <div
      data-layer-row
      data-id={id}
      className={cellClassName}
      style={indentStyle}
      {...dragHandleListeners}
      {...dragHandleAttributes}
      onMouseDown={(e) => {
        e.stopPropagation();
        if (e.button === 0) onSelect(id, e);
      }}
      onMouseEnter={() => onHover?.(id)}
      onMouseLeave={() => onHoverEnd?.()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu?.(id, e);
      }}
    >
      {showMaskConnector && (
        <MaskTreeConnector childCount={maskConnectorChildCount} rowGap={maskConnectorRowGap} />
      )}

      <div className='relative flex min-w-0 flex-1 items-center gap-2 pl-4'>
        {showChevron && (
          <button
            type='button'
            className='absolute inset-y-1.5 left-0 flex items-center'
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand?.();
            }}
          >
            <ChevronRight
              size={12}
              className={`text-(--content-neutral-medium) transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            />
          </button>
        )}

        <div className='flex min-w-0 flex-1 items-center gap-1'>
          <LayerThumbnail layer={layer} iconKind={iconKind} />
          {isShared && (
            <span className='flex shrink-0 items-center pl-1'>
              <Component size={14} className='text-(--content-others-component)' />
            </span>
          )}

          <div
            className='flex min-w-0 flex-1 rounded-sm p-1'
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (!onRename) return;
              isCommitted.current = false;
              setEditing(true);
              setDraft(prefill);
              setTimeout(() => inputRef.current?.select(), 0);
            }}
          >
            {editing ? (
              <input
                ref={inputRef}
                className='w-full text-xs leading-4 bg-transparent outline-none border-b border-(--border-primary-default) text-(--content-neutral-strong)'
                value={draft}
                maxLength={NAME_MAX_LENGTH}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') {
                    isCommitted.current = true;
                    setEditing(false);
                  }
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span
                onMouseEnter={showTitleWhenTruncated}
                className={`t12-regular truncate block ${
                  isShared
                    ? 'text-(--content-others-component)'
                    : parentRestrictionCount > 0
                      ? 'text-(--content-neutral-medium)'
                      : 'text-(--content-neutral-strong)'
                }`}
              >
                {name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right section: lock (persist when locked) + eye (persist when hidden) + parent dots */}
      <div className='flex items-center gap-1 shrink-0'>
        {/* Lock icon — always visible when layer is locked (R-L05) */}
        <button
          type='button'
          className={`flex size-5 cursor-pointer items-center justify-center transition-opacity ${
            isLocked || showActions ? 'opacity-100' : 'opacity-0'
          }`}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLock(id);
          }}
          aria-label={isLocked ? 'Unlock' : 'Lock'}
        >
          {isLocked ? (
            <Lock size={12} className='text-(--content-neutral-strong)' />
          ) : (
            <LockOpen size={12} className='text-(--content-neutral-strong)' />
          )}
        </button>

        {/* Visibility — persist 🚫👁 when hidden (R-L05); hover shows both (R-L04) */}
        <div
          className={`flex items-center transition-opacity ${!isVisible || showActions ? 'opacity-100' : 'opacity-0'}`}
        >
          <button
            type='button'
            className='flex size-5 cursor-pointer items-center justify-center'
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisibility(id);
            }}
            aria-label={isVisible ? 'Hide' : 'Show'}
          >
            {isVisible ? (
              <Eye size={12} className='text-(--content-neutral-strong)' />
            ) : (
              <EyeOff size={12} className='text-(--content-neutral-strong)' />
            )}
          </button>
        </div>
        {/* Parent dots — always visible when > 0 (R-L06); info only, not clickable */}
        {parentRestrictionCount > 0 && (
          <div className='flex items-center gap-1' aria-hidden='true'>
            {Array.from({ length: parentRestrictionCount }).map((_, i) => (
              <span key={i} className='text-xs leading-none text-(--content-neutral-medium)'>
                •
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
