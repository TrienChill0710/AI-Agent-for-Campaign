'use client';

import { togglePrintAreaMultiSelect } from '@/lib/editor/togglePrintAreaMultiSelect';
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import type { DraggableSyntheticListeners, DraggableAttributes } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  useMockupEditorStore,
  useMockupWorkspaceStore,
  usePerspectiveSessionStore,
  usePrintAreas,
  useSkewSessionStore,
  useWarpSessionStore,
  selectIsTransformMode,
} from '@/stores/mockup';
import { useLayerKeyboardShortcuts } from '@/hooks/editor/useLayerKeyboardShortcuts';
import { EditMode } from '@/enums/global.enum';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import {
  SquareDashedMousePointer,
  X,
  GripVertical,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  ChevronUp,
  ChevronDown,
  Eclipse,
} from 'lucide-react';
import { useRef, useState, useMemo, useCallback, memo } from 'react';
import Image from 'next/image';
import Divider from '@/components/common/Divider';
import FillBackgroundDefault from '@/assets/images/fill-bg-default.svg';
import { ContextMenu } from '../toolbar/ContextMenu';
import { MockupCanvasContextMenu } from '../canvas/MockupCanvasContextMenu';
import { MOCKUP_IMAGE_NODE_ID } from '../nodes/MockupImageNode';
import { usePrintAreaToolbar } from '@/hooks/editor/usePrintAreaToolbar';
import Button from '@/components/system/Button/Button';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

// ─── Constants & Types ───────────────────────────────────────────────────────

const GROUP_PREFIX = 'group-';
const MASK_PREFIX = 'mask-';

interface DndItem {
  id: string;
  type: 'print-area' | 'mask-group';
  paId: string;
  children?: string[]; // IDs of children (paId + maskIds)
}

// ─── Layer row ───────────────────────────────────────────────────────────────

interface PrintAreaRowProps {
  id: string;
  name: string;
  imageSrc?: string;
  isActive: boolean;
  isMultiSelected: boolean;
  isVisible: boolean;
  isLocked: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onSelect: (id: string, e: React.MouseEvent) => void;
  onRename: (id: string, newName: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onBringToFront: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onSendToBack: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onCopyProperties?: () => void;
  onPasteProperties?: () => void;
  isPropertiesClipboardEmpty?: boolean;
  // dnd-kit — applied only on the grip button
  dragHandleRef?: (el: HTMLElement | null) => void;
  dragHandleListeners?: DraggableSyntheticListeners;
  dragHandleAttributes?: DraggableAttributes;
  isDragging?: boolean;
  isNested?: boolean;
}

const layerIconButtonClass =
  'size-4 !rounded-none !border-b-0 data-[hovered]:!border-b-0 cursor-pointer [&>span]:!text-(--content-neutral-strong)';
const hoverOnlyWrapperClass = 'hidden group-hover/row:inline-flex';
const layerStateIconClass =
  'text-(--content-neutral-medium) group-hover/row:text-(--content-neutral-strong)';

const PrintAreaRow = memo(function PrintAreaRow({
  id,
  name,
  imageSrc,
  isActive,
  isMultiSelected,
  isVisible,
  isLocked,
  isFirst,
  isLast,
  onSelect,
  onRename,
  onToggleVisibility,
  onToggleLock,
  onBringToFront,
  onBringForward,
  onSendBackward,
  onSendToBack,
  onDelete,
  onDuplicate,
  onCopyProperties,
  onPasteProperties,
  isPropertiesClipboardEmpty,
  dragHandleRef,
  dragHandleListeners,
  dragHandleAttributes,
  isDragging,
  isNested,
}: PrintAreaRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const commitRename = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed) {
      onRename(id, trimmed);
    } else {
      setDraft(name);
    }
  };

  return (
    <div
      data-print-area-row
      className={`group/row relative flex h-11 shrink-0 items-center gap-1 rounded-lg border cursor-pointer transition-colors ${
        isDragging
          ? 'border-2 border-(--border-primary-default) bg-(--background-common-surface) px-2.5 opacity-60 shadow-md'
          : isMultiSelected
            ? 'border-2 border-(--border-primary-default) bg-(--background-common-surface) px-2.5 hover:bg-(--background-neutral-light)'
            : isActive
              ? 'border-2 border-(--border-primary-default) bg-(--background-common-surface) px-2.5 hover:bg-(--background-neutral-light)'
              : 'border-(--border-neutral-light) bg-(--background-common-surface) px-2.75 hover:bg-(--background-neutral-light)'
      } ${isNested ? 'ml-0' : ''}`}
      onMouseDown={(e) => {
        if (e.button === 0) onSelect(id, e);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(true);
      }}
    >
      {imageSrc ? (
        <div className='relative mr-1 w-6 h-6 rounded border border-(--border-neutral-light) overflow-hidden shrink-0'>
          <Image
            src={imageSrc}
            alt=''
            fill
            sizes='24px'
            className='object-cover'
            unoptimized={/^(blob:|data:)/.test(imageSrc)}
          />
        </div>
      ) : (
        <div className='mr-1 flex size-6 shrink-0 items-center justify-center'>
          <SquareDashedMousePointer size={16} className='text-(--content-neutral-medium)' />
        </div>
      )}

      <div
        className='flex-1 min-w-0 px-1'
        onDoubleClick={(e) => {
          e.stopPropagation();
          setEditing(true);
          setDraft(name);
          setTimeout(() => inputRef.current?.select(), 0);
        }}
      >
        {editing ? (
          <input
            ref={inputRef}
            className='w-full text-xs bg-transparent outline-none border-b border-(--border-primary-default) text-(--content-neutral-strong)'
            value={draft}
            maxLength={255}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') {
                setEditing(false);
                setDraft(name);
              }
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className='t12-regular text-(--content-neutral-strong) truncate block'>{name}</span>
        )}
      </div>

      <div className='flex items-center gap-3 shrink-0'>
        <Button
          variant='ghost'
          color='neutral'
          size='small'
          icon='left'
          iconElement={
            isLocked ? (
              <Lock size={12} className={layerStateIconClass} />
            ) : (
              <LockOpen size={12} className='text-(--content-neutral-strong)' />
            )
          }
          className={layerIconButtonClass}
          wrapperClassName={isLocked ? 'inline-flex' : hoverOnlyWrapperClass}
          aria-label={isLocked ? 'Unlock' : 'Lock'}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLock(id);
          }}
        />
        <Button
          variant='ghost'
          color='neutral'
          size='small'
          icon='left'
          iconElement={
            isVisible ? (
              <Eye size={12} className='text-(--content-neutral-strong)' />
            ) : (
              <EyeOff size={12} className={layerStateIconClass} />
            )
          }
          className={layerIconButtonClass}
          wrapperClassName={isVisible ? hoverOnlyWrapperClass : 'inline-flex'}
          aria-label={isVisible ? 'Hide' : 'Show'}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisibility(id);
          }}
        />

        {/* Grip dots — drag handle + context menu trigger */}
        <div className='relative shrink-0'>
          <Button
            variant='ghost'
            color='neutral'
            size='small'
            icon='left'
            iconElement={<GripVertical size={12} className='text-(--content-neutral-strong)' />}
            aria-label='Layer actions'
            ref={dragHandleRef}
            className={`${layerIconButtonClass} cursor-grab active:cursor-grabbing`}
            {...dragHandleListeners}
            {...dragHandleAttributes}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
          />
          <ContextMenu
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
            onBringToFront={() => onBringToFront(id)}
            onBringForward={() => onBringForward(id)}
            onSendBackward={() => onSendBackward(id)}
            onSendToBack={() => onSendToBack(id)}
            onToggleVisibility={() => onToggleVisibility(id)}
            onToggleLock={() => onToggleLock(id)}
            onDelete={() => onDelete(id)}
            onDuplicate={() => onDuplicate(id)}
            onCopyProperties={onCopyProperties}
            onPasteProperties={onPasteProperties}
            isPropertiesClipboardEmpty={isPropertiesClipboardEmpty}
            isTopLayer={isFirst}
            isBottomLayer={isLast}
            isVisible={isVisible}
            isLocked={isLocked}
          />
        </div>
      </div>
    </div>
  );
});

// ─── Mask row ───────────────────────────────────────────────────────────────

interface MaskRowProps {
  id: string;
  name: string;
  isDragging?: boolean;
  dragHandleRef?: (el: HTMLElement | null) => void;
  dragHandleListeners?: DraggableSyntheticListeners;
  dragHandleAttributes?: DraggableAttributes;
}

const MaskRow = memo(function MaskRow({
  name,
  isDragging,
  dragHandleRef,
  dragHandleListeners,
  dragHandleAttributes,
}: MaskRowProps) {
  return (
    <div
      data-mask-child-shape
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors ${
        isDragging
          ? 'border-(--border-primary-default) bg-(--background-primary-subtle) opacity-60'
          : 'border-(--border-neutral-light) bg-(--background-common-surface)'
      }`}
    >
      <Eclipse size={13} className='text-(--content-neutral-medium) shrink-0' />
      <span className='text-xs text-(--content-neutral-medium) flex-1 truncate'>{name}</span>
      <div
        ref={dragHandleRef}
        {...dragHandleListeners}
        {...dragHandleAttributes}
        className='cursor-grab active:cursor-grabbing'
      >
        <GripVertical size={13} className='text-(--content-neutral-light)' />
      </div>
    </div>
  );
});

// ─── Sortable wrappers ───────────────────────────────────────────────────────

type SortableRowProps = Omit<
  PrintAreaRowProps,
  'dragHandleRef' | 'dragHandleListeners' | 'dragHandleAttributes' | 'isDragging'
>;

const SortablePrintAreaRow = memo(function SortablePrintAreaRow(props: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: props.id,
    disabled: props.isLocked,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 100 : undefined,
    position: 'relative' as const,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <PrintAreaRow
        {...props}
        dragHandleRef={setActivatorNodeRef}
        dragHandleListeners={listeners}
        dragHandleAttributes={attributes}
        isDragging={isDragging}
      />
    </div>
  );
});

const SortableMaskRow = memo(function SortableMaskRow({ id, name }: { id: string; name: string }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 100 : undefined,
    position: 'relative' as const,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <MaskRow
        id={id}
        name={name}
        isDragging={isDragging}
        dragHandleRef={setActivatorNodeRef}
        dragHandleListeners={listeners}
        dragHandleAttributes={attributes}
      />
    </div>
  );
});

// ─── Mask Group Sortable ─────────────────────────────────────────────────────

interface SortableMaskGroupProps {
  id: string; // group id
  pa: PrintAreaData;
  childrenIds: string[];
  selectedPrintAreaId: string | null;
  selectedPrintAreaIds: string[];
  onSelect: (id: string, e: React.MouseEvent) => void;
  onRename: (id: string, newName: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onBringToFront: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onSendToBack: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onCopyProperties: () => void;
  onPasteProperties: () => void;
  isPropertiesClipboardEmpty: boolean;
  onRelease: () => void;
}

const SortableMaskGroup = memo(function SortableMaskGroup({
  id,
  pa,
  childrenIds,
  selectedPrintAreaId,
  selectedPrintAreaIds,
  onSelect,
  onRename,
  onToggleVisibility,
  onToggleLock,
  onBringToFront,
  onBringForward,
  onSendBackward,
  onSendToBack,
  onDelete,
  onDuplicate,
  onCopyProperties,
  onPasteProperties,
  isPropertiesClipboardEmpty,
  onRelease,
}: SortableMaskGroupProps) {
  const [expanded, setExpanded] = useState(true);

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 100 : undefined,
    position: 'relative' as const,
  };

  return (
    <div ref={setNodeRef} style={style} className='flex flex-col gap-1'>
      {/* Group header */}
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
          isDragging
            ? 'border-(--border-primary-default) bg-(--background-primary-subtle) opacity-60 shadow-md'
            : 'border-(--border-neutral-light) bg-(--background-common-surface)'
        }`}
      >
        <button
          type='button'
          className='w-4 h-4 flex items-center justify-center shrink-0 cursor-pointer'
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? (
            <ChevronUp size={12} className='text-(--content-neutral-medium)' />
          ) : (
            <ChevronDown size={12} className='text-(--content-neutral-medium)' />
          )}
        </button>
        <Eclipse size={14} className='text-(--content-neutral-medium) shrink-0' />
        <span className='text-xs font-medium text-(--content-neutral-strong) flex-1 truncate'>
          Mask group
        </span>

        {/* Header Grip */}
        <div
          ref={setActivatorNodeRef}
          {...listeners}
          {...attributes}
          className='cursor-grab active:cursor-grabbing p-1 rounded hover:bg-(--background-neutral-subtle)'
        >
          <GripVertical size={14} className='text-(--content-neutral-medium)' />
        </div>

        <button
          type='button'
          className='w-4 h-4 flex items-center justify-center shrink-0 cursor-pointer rounded hover:bg-(--background-neutral-subtle)'
          title='Release mask'
          onClick={(e) => {
            e.stopPropagation();
            onRelease();
          }}
        >
          <X size={12} className='text-(--content-neutral-medium)' />
        </button>
      </div>

      {/* Children Context - keep in DOM during drag for stable dnd-kit rect measurement, hide visually */}
      {expanded && (
        <div
          className={`flex flex-col gap-1 pl-4 ${
            isDragging ? 'opacity-0 pointer-events-none' : ''
          }`}
        >
          <SortableContext items={childrenIds} strategy={verticalListSortingStrategy}>
            {childrenIds.map((cid) => {
              if (cid === pa.id) {
                return (
                  <SortablePrintAreaRow
                    key={cid}
                    id={cid}
                    name={pa.name}
                    imageSrc={pa.designImage}
                    isActive={cid === selectedPrintAreaId}
                    isMultiSelected={selectedPrintAreaIds.includes(cid)}
                    isVisible={pa.visible !== false}
                    isLocked={pa.locked === true}
                    onSelect={onSelect}
                    onRename={onRename}
                    onToggleVisibility={onToggleVisibility}
                    onToggleLock={onToggleLock}
                    onBringToFront={onBringToFront}
                    onBringForward={onBringForward}
                    onSendBackward={onSendBackward}
                    onSendToBack={onSendToBack}
                    onDelete={onDelete}
                    onDuplicate={onDuplicate}
                    onCopyProperties={onCopyProperties}
                    onPasteProperties={onPasteProperties}
                    isPropertiesClipboardEmpty={isPropertiesClipboardEmpty}
                    isNested
                  />
                );
              }
              const mask = pa.masks?.find((m) => m.id === cid || `${MASK_PREFIX}${m.id}` === cid);
              if (mask) {
                return <SortableMaskRow key={cid} id={cid} name={mask.name} />;
              }
              return null;
            })}
          </SortableContext>
        </div>
      )}
    </div>
  );
});

// ─── Main LayersPanel ────────────────────────────────────────────────────────

export const LayersPanel = () => {
  const printAreas = usePrintAreas();
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const selectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const bringToFront = useMockupEditorStore((s) => s.bringToFront);
  const bringForward = useMockupEditorStore((s) => s.bringForward);
  const sendBackward = useMockupEditorStore((s) => s.sendBackward);
  const sendToBack = useMockupEditorStore((s) => s.sendToBack);
  const toggleVisibility = useMockupEditorStore((s) => s.toggleVisibility);
  const toggleLock = useMockupEditorStore((s) => s.toggleLock);
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const mockupImageUrl = useMockupEditorStore((s) => s.currentMockupImageUrl);
  const selectedLayerType = useMockupEditorStore((s) => s.selectedLayerType);
  const backgroundTransform = useMockupEditorStore((s) => s.backgroundTransform);
  const propertiesClipboard = useMockupEditorStore((s) => s.propertiesClipboard);

  const { handleCopyProperties, handlePasteProperties, handleReleaseMask } = usePrintAreaToolbar();

  const handleClose = () => useMockupEditorStore.setState({ activeLeftPanelTab: null });

  const selectMockupImageLayer = useCallback(() => {
    useMockupEditorStore.setState({
      selectedNodeId: MOCKUP_IMAGE_NODE_ID,
      selectedPrintAreaId: null,
      selectedPrintAreaIds: [],
      isPrintAreaSelected: false,
      selectedLayerType: 'mockup-image',
      rightPanelMode: EditMode.PROPERTIES,
    });
  }, []);

  const [bgMenuOpen, setBgMenuOpen] = useState(false);
  const [bgMenuPos, setBgMenuPos] = useState<{ x: number; y: number } | undefined>(undefined);
  const [mockupImageMenuPos, setMockupImageMenuPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [activeId, setActiveId] = useState<string | null>(null);

  useLayerKeyboardShortcuts(printAreas);

  // ─── DND Structure ─────────────────────────────────────────────────────────

  const displayAreas = useMemo(() => [...printAreas].reverse(), [printAreas]);

  // Map each PA to a DndItem
  const dndItems: DndItem[] = useMemo(() => {
    return displayAreas.map((pa) => {
      const hasMask = (pa.masks?.length ?? 0) > 0;
      if (hasMask) {
        return {
          id: `${GROUP_PREFIX}${pa.id}`,
          type: 'mask-group',
          paId: pa.id,
          children: [pa.id, ...(pa.masks?.map((m) => `${MASK_PREFIX}${m.id}`) ?? [])],
        };
      }
      return {
        id: pa.id,
        type: 'print-area',
        paId: pa.id,
      };
    });
  }, [displayAreas]);

  const rootIds = useMemo(() => dndItems.map((item) => item.id), [dndItems]);

  // ─── Event Handlers ────────────────────────────────────────────────────────

  const handleSelect = useCallback((id: string, e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey) {
      const { selectedPrintAreaIds: cur, selectedPrintAreaId } = useMockupEditorStore.getState();
      useMockupEditorStore.setState({
        selectedPrintAreaIds: togglePrintAreaMultiSelect(cur, selectedPrintAreaId, id),
      });
      return;
    }
    if (e.shiftKey) {
      // Read printAreas fresh from the store at click time (not at render time)
      // so this callback's identity stays stable and memoized rows skip re-render.
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      const areas = useMockupEditorStore.getState().allPrintAreas[activeId] ?? [];
      const cur = useMockupEditorStore.getState().selectedPrintAreaIds;
      const lastId = useMockupEditorStore.getState().selectedPrintAreaId;
      const lastIdx = areas.findIndex((pa) => pa.id === lastId);
      const clickIdx = areas.findIndex((pa) => pa.id === id);
      if (lastIdx >= 0 && clickIdx >= 0) {
        const min = Math.min(lastIdx, clickIdx);
        const max = Math.max(lastIdx, clickIdx);
        const range = areas.slice(min, max + 1).map((pa) => pa.id);
        useMockupEditorStore.setState({
          selectedPrintAreaIds: Array.from(new Set([...cur, ...range])),
        });
      }
      return;
    }
    useMockupEditorStore.setState({
      selectedPrintAreaId: id,
      selectedNodeId: id,
      selectedPrintAreaIds: [],
      isPrintAreaSelected: true,
      selectedLayerType: 'print-area',
      rightPanelMode: EditMode.PROPERTIES,
    });
  }, []);

  const handleRename = useCallback(
    (id: string, newName: string) => {
      setPrintAreas((prev) => prev.map((pa) => (pa.id === id ? { ...pa, name: newName } : pa)));
    },
    [setPrintAreas],
  );

  const handleDelete = useCallback(
    (id: string) => {
      // Block deletion while a transform session is active — deleting a
      // print area mid-session orphans the session store.
      if (selectIsTransformMode(useMockupEditorStore.getState())) return;

      setPrintAreas((prev) => prev.filter((pa) => pa.id !== id));
      if (useMockupEditorStore.getState().selectedPrintAreaId === id) {
        useSkewSessionStore.getState().clear();
        usePerspectiveSessionStore.getState().clear();
        useWarpSessionStore.getState().clear();
        useMockupEditorStore.setState({
          selectedPrintAreaId: null,
          selectedNodeId: null,
          isPrintAreaSelected: false,
          selectedLayerType: null,
          rightPanelMode: EditMode.TUTORIAL,
        });
      }
    },
    [setPrintAreas],
  );

  const handleDuplicate = useCallback(
    (id: string) => {
      // Read printAreas fresh from the store at click time so this callback's
      // identity stays stable and memoized rows skip re-render.
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      const areas = useMockupEditorStore.getState().allPrintAreas[activeId] ?? [];
      const pa = areas.find((p) => p.id === id);
      if (!pa) return;
      const copy = {
        ...pa,
        id: `pa_${Date.now()}`,
        name: `${pa.name} (Copy)`,
        left: pa.left + 15,
        top: pa.top + 15,
      };
      setPrintAreas((prev) => [...prev, copy]);
    },
    [setPrintAreas],
  );

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
  );

  const customCollisionDetection = useCallback(
    (args: Parameters<typeof closestCenter>[0]) => {
      if (!activeId) return closestCenter(args);
      const isRoot = rootIds.includes(activeId);
      if (isRoot) {
        const filtered = args.droppableContainers.filter((c) => rootIds.includes(c.id.toString()));
        if (filtered.length === 0) return [];
        return closestCenter({ ...args, droppableContainers: filtered });
      }
      const parent = dndItems.find((g) => g.children?.includes(activeId));
      if (parent?.children) {
        // Nested child: allow siblings + root for drag-out, but not other groups' children
        const allowed = new Set([...parent.children, ...rootIds]);
        const filtered = args.droppableContainers.filter((c) => allowed.has(c.id.toString()));
        if (filtered.length === 0) return [];
        return closestCenter({ ...args, droppableContainers: filtered });
      }
      return closestCenter(args);
    },
    [activeId, rootIds, dndItems],
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id.toString());
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = active.id.toString();
    const overId = over.id.toString();

    // Case 1: Reordering at root level
    if (rootIds.includes(activeId)) {
      if (!rootIds.includes(overId)) return; // Prevent dropping header into nested list

      const oldIdx = rootIds.indexOf(activeId);
      const newIdx = rootIds.indexOf(overId);

      const newRootIds = arrayMove(rootIds, oldIdx, newIdx);
      // Map back to printAreas order (reverse of display order)
      const newOrder: PrintAreaData[] = [];
      [...newRootIds].reverse().forEach((id) => {
        const paId = id.startsWith(GROUP_PREFIX) ? id.replace(GROUP_PREFIX, '') : id;
        const pa = printAreas.find((p) => p.id === paId);
        if (pa) newOrder.push(pa);
      });
      setPrintAreas(newOrder);
      return;
    }

    // Case 2: Reordering inside a group
    const parentGroup = dndItems.find((group) => group.children?.includes(activeId));
    if (parentGroup?.children) {
      const oldIdx = parentGroup.children.indexOf(activeId);
      const newIdx = parentGroup.children.indexOf(overId);

      // If overId is not in the same group, it might be dragging OUT
      if (newIdx === -1) {
        // Dragging out of group
        const targetPaId = parentGroup.paId;
        const activePaId = activeId; // If it's the PA itself

        if (activePaId === targetPaId) {
          // Artwork dragged out -> Release mask
          handleReleaseMask(undefined, targetPaId);
        } else if (activeId.startsWith(MASK_PREFIX)) {
          // Mask dragged out -> Also release this specific mask
          const maskId = activeId.replace(MASK_PREFIX, '');
          handleReleaseMask(maskId, targetPaId);
        }
        return;
      }

      // Reorder within group
      const newChildren = arrayMove(parentGroup.children, oldIdx, newIdx);

      // Stay Above Base Rule: Eclipse (mask-*) must stay at the bottom
      const eclipseIdx = newChildren.findIndex((id) => id.startsWith(MASK_PREFIX));
      if (eclipseIdx !== -1 && eclipseIdx < newChildren.length - 1) {
        // Force eclipse to the end
        const item = newChildren.splice(eclipseIdx, 1)[0];
        newChildren.push(item);
      }

      // Sync back to store
      const targetPaId = parentGroup.paId;
      setPrintAreas((prev) =>
        prev.map((pa) => {
          if (pa.id !== targetPaId || !pa.masks) return pa;
          const sortedMasks = newChildren
            .filter((id) => id.startsWith(MASK_PREFIX))
            .map((id) => {
              const mid = id.replace(MASK_PREFIX, '');
              return pa.masks?.find((m) => m.id === mid);
            })
            .filter((mask): mask is NonNullable<typeof pa.masks>[number] => Boolean(mask));
          return { ...pa, masks: sortedMasks };
        }),
      );
    }
  };

  return (
    <div className='w-65 h-full bg-(--background-common-surface) border border-(--border-neutral-light) rounded-2xl flex flex-col overflow-hidden'>
      <div className='shrink-0 border-b border-(--border-neutral-light) px-3.75 py-4.75'>
        <div className='flex h-6 items-center justify-between gap-4'>
          <span className='t12-semibold truncate text-(--content-neutral-medium)'>Layers</span>
          <button
            type='button'
            onClick={handleClose}
            className='w-6 h-6 flex items-center justify-center rounded hover:bg-(--background-neutral-subtle) transition-colors cursor-pointer'
          >
            <X size={16} className='text-(--content-neutral-medium)' />
          </button>
        </div>
      </div>

      <div className='flex flex-col gap-2 px-3.75 py-5 overflow-y-auto flex-1'>
        <DndContext
          sensors={sensors}
          collisionDetection={customCollisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={rootIds} strategy={verticalListSortingStrategy}>
            {dndItems.map((item) => {
              const pa = printAreas.find((p) => p.id === item.paId);
              if (!pa) return null;

              if (item.type === 'mask-group' && item.children) {
                return (
                  <SortableMaskGroup
                    key={item.id}
                    id={item.id}
                    pa={pa}
                    childrenIds={item.children}
                    selectedPrintAreaId={selectedPrintAreaId}
                    selectedPrintAreaIds={selectedPrintAreaIds}
                    onSelect={handleSelect}
                    onRename={handleRename}
                    onToggleVisibility={toggleVisibility}
                    onToggleLock={toggleLock}
                    onBringToFront={bringToFront}
                    onBringForward={bringForward}
                    onSendBackward={sendBackward}
                    onSendToBack={sendToBack}
                    onDelete={handleDelete}
                    onDuplicate={handleDuplicate}
                    onCopyProperties={handleCopyProperties}
                    onPasteProperties={handlePasteProperties}
                    isPropertiesClipboardEmpty={!propertiesClipboard}
                    onRelease={() => handleReleaseMask(undefined, pa.id)}
                  />
                );
              }

              return (
                <SortablePrintAreaRow
                  key={item.id}
                  id={item.id}
                  name={pa.name}
                  imageSrc={pa.designImage}
                  isActive={pa.id === selectedPrintAreaId}
                  isMultiSelected={selectedPrintAreaIds.includes(pa.id)}
                  isVisible={pa.visible !== false}
                  isLocked={pa.locked === true}
                  onSelect={handleSelect}
                  onRename={handleRename}
                  onToggleVisibility={toggleVisibility}
                  onToggleLock={toggleLock}
                  onBringToFront={bringToFront}
                  onBringForward={bringForward}
                  onSendBackward={sendBackward}
                  onSendToBack={sendToBack}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                  onCopyProperties={handleCopyProperties}
                  onPasteProperties={handlePasteProperties}
                  isPropertiesClipboardEmpty={!propertiesClipboard}
                />
              );
            })}
          </SortableContext>
        </DndContext>

        <div
          className={`flex h-12 shrink-0 items-center gap-2 rounded-lg border cursor-pointer transition-colors ${
            selectedLayerType === 'mockup-image'
              ? 'border-2 border-(--border-primary-default) bg-(--background-common-surface) px-2.5 hover:bg-(--background-neutral-light)'
              : 'border-(--border-neutral-light) bg-(--background-common-surface) px-2.75 hover:bg-(--background-neutral-light)'
          }`}
          onClick={selectMockupImageLayer}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            selectMockupImageLayer();
            setMockupImageMenuPos({ x: e.clientX, y: e.clientY });
          }}
        >
          <div className='relative w-6 h-6 rounded border border-(--border-neutral-light) overflow-hidden shrink-0'>
            {mockupImageUrl ? (
              <Image
                src={mockupImageUrl}
                alt=''
                fill
                sizes='24px'
                className='object-cover'
                unoptimized={/^(blob:|data:)/.test(mockupImageUrl)}
              />
            ) : (
              <div className='w-full h-full bg-(--background-neutral-subtle)' />
            )}
          </div>
          <span className='t12-regular text-(--content-neutral-strong) flex-1 truncate px-1'>
            Mockup Image
          </span>
          <span className='flex size-4 shrink-0 items-center justify-center'>
            <GripVertical size={12} className='text-(--content-neutral-strong)' />
          </span>
        </div>

        <div
          className={`flex h-15 shrink-0 items-center gap-2.5 rounded-lg border cursor-pointer transition-colors ${
            selectedLayerType === 'background'
              ? 'border-2 border-(--border-primary-default) bg-(--background-common-surface) px-2.5 hover:bg-(--background-neutral-light)'
              : 'border-(--border-neutral-light) bg-(--background-common-surface) px-2.75 hover:bg-(--background-neutral-light)'
          }`}
          onClick={() => {
            useMockupEditorStore.setState({
              selectedNodeId: null,
              selectedPrintAreaId: null,
              selectedPrintAreaIds: [],
              isPrintAreaSelected: false,
              selectedLayerType: 'background',
              rightPanelMode: EditMode.BACKGROUND,
              openBackgroundColorPicker: Date.now(),
            });
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setBgMenuPos({ x: e.clientX, y: e.clientY });
            setBgMenuOpen(true);
          }}
        >
          <div className='w-6 h-6 flex justify-end rounded border border-(--border-neutral-light) overflow-hidden shrink-0'>
            <FillBackgroundDefault />
          </div>
          <div className='flex flex-col gap-1 flex-1 min-w-0'>
            <span className='t12-regular text-(--content-neutral-strong) truncate'>Background</span>
            <div className='t12-regular flex items-center gap-2 text-(--content-neutral-light)'>
              <span>{backgroundTransform.color.toUpperCase()}</span>
              <Divider orientation='vertical' className='h-2.5' />
              <span>{backgroundTransform.opacity}%</span>
            </div>
          </div>
        </div>
        <ContextMenu
          isOpen={bgMenuOpen}
          onClose={() => setBgMenuOpen(false)}
          isBackgroundLayer
          position={bgMenuPos}
        />
        <MockupCanvasContextMenu
          position={mockupImageMenuPos}
          onClose={() => setMockupImageMenuPos(null)}
          isTopLayer={false}
          isBottomLayer={false}
          isVisible
          isLocked={false}
        />
      </div>
    </div>
  );
};
