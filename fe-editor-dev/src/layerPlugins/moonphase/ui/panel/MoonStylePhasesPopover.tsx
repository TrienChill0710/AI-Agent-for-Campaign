'use client';

import { DndContext } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ImageUp, X } from 'lucide-react';
import NextImage from 'next/image';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import { useSortableReorderList } from '@/hooks/useSortableReorderList';
import { MOON_PHASE_COUNT, MOON_PHASE_NAMES } from '../../data/engine/moonphase-date';
import type { MoonphaseCustomStyle, MoonphaseImage } from '../../data/schema';
import type { MoonStyle } from '../../data/styles';
import { MOONPHASE_UPLOAD_ACCEPT } from './useMoonphaseUploads';

const POPOVER_GAP = 12;
const NAME_MAX_LENGTH = 255;
const TITLE_CLASS = 't12-semibold text-(--content-neutral-strong)';
const ROW_CLASS = 'flex items-center gap-3 rounded-xl p-2';

function PhaseThumb({ src }: { src: string }): React.ReactElement {
  return (
    <span className='flex size-15 shrink-0 items-center justify-center rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-1.5'>
      <span className='relative block size-full'>
        <NextImage src={src} alt='' fill sizes='45px' unoptimized className='object-contain' />
      </span>
    </span>
  );
}

function IconButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={label}
      onClick={onPress}
      onPointerDown={(event) => event.stopPropagation()}
      className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded p-1 text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-subtle)'
    >
      <X size={16} />
    </button>
  );
}

function SortablePhaseRow({
  id,
  image,
  onRemove,
}: {
  id: string;
  image: MoonphaseImage;
  onRemove: () => void;
}): React.ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      className={`${ROW_CLASS} relative cursor-grab bg-(--background-common-surface) hover:bg-(--background-neutral-light) ${
        isDragging ? 'cursor-grabbing bg-(--background-neutral-light) shadow-lg' : ''
      }`}
      {...attributes}
      {...listeners}
    >
      <PhaseThumb src={image.src} />
      <span className='t12-medium min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
        {image.name}
      </span>
      <IconButton label={`Remove ${image.name}`} onPress={onRemove} />
    </div>
  );
}

function StyleNameInput({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => void;
}): React.ReactElement {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const next = draft?.trim().slice(0, NAME_MAX_LENGTH);
    setDraft(null);
    if (next && next !== name) onRename(next);
  };
  return (
    <input
      aria-label='Moonphase style name'
      value={draft ?? name}
      maxLength={NAME_MAX_LENGTH}
      size={Math.max(1, (draft ?? name).length)}
      onFocus={() => setDraft(name)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') setDraft(null);
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
      }}
      className={`${TITLE_CLASS} min-w-0 cursor-text bg-transparent outline-none`}
    />
  );
}

export interface MoonStylePhasesPopoverProps {
  style: MoonStyle;
  custom?: MoonphaseCustomStyle;
  triggerRef: React.RefObject<HTMLElement | null>;
  isUploading: boolean;
  onClose: () => void;
  onRename: (name: string) => void;
  onRemove: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onUpload: (files: File[]) => void;
}

export default function MoonStylePhasesPopover({
  style,
  custom,
  triggerRef,
  isUploading,
  onClose,
  onRename,
  onRemove,
  onMove,
  onUpload,
}: MoonStylePhasesPopoverProps): React.ReactElement {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const phases = custom?.images ?? [];
  const ids = useMemo(() => phases.map((image, index) => `${index}-${image.src}`), [phases]);
  const { dndContextProps } = useSortableReorderList(ids, onMove);
  const missing = MOON_PHASE_COUNT - phases.length;
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    sectionRef.current?.focus();
  }, []);

  return (
    <PanelPopover
      isOpen
      triggerRef={triggerRef}
      onClose={onClose}
      panelGap={POPOVER_GAP}
      alignToPanelTop
    >
      <section
        ref={sectionRef}
        tabIndex={-1}
        data-panel
        aria-label={`${style.name} phases`}
        className='editor-side-panel-height flex w-65 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface) outline-none'
      >
        <div className='flex shrink-0 items-center justify-between gap-3 border-b border-(--border-neutral-light) p-4'>
          <div className='flex min-w-0 items-center gap-1'>
            {custom ? (
              <StyleNameInput name={custom.name} onRename={onRename} />
            ) : (
              <span className={`${TITLE_CLASS} truncate`}>{style.name}</span>
            )}
            {custom ? (
              <span className={`${TITLE_CLASS} shrink-0`}>
                ({phases.length}/{MOON_PHASE_COUNT})
              </span>
            ) : null}
          </div>
          <IconButton label='Close moonphase style' onPress={onClose} />
        </div>
        <div className='flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pt-3 pb-3'>
          {custom ? (
            <DndContext {...dndContextProps}>
              <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                {phases.map((image, index) => (
                  <SortablePhaseRow
                    key={ids[index]}
                    id={ids[index]}
                    image={image}
                    onRemove={() => onRemove(index)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          ) : (
            style.phases.map((src, index) =>
              src ? (
                <div key={MOON_PHASE_NAMES[index]} className={ROW_CLASS}>
                  <PhaseThumb src={src} />
                  <span className='t12-medium min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
                    {MOON_PHASE_NAMES[index]}
                  </span>
                </div>
              ) : null,
            )
          )}
          {custom && missing > 0 ? (
            <button
              type='button'
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className='mt-1 flex h-16 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-(--border-neutral-medium) text-(--content-neutral-strong) disabled:cursor-wait disabled:opacity-60'
            >
              <ImageUp size={16} className='text-(--content-neutral-medium)' />
              <span className='t12-medium'>Upload photo</span>
              <span className='t12-medium text-(--content-neutral-light)'>(0/{missing})</span>
            </button>
          ) : null}
          <input
            ref={fileInputRef}
            type='file'
            multiple
            accept={MOONPHASE_UPLOAD_ACCEPT}
            className='hidden'
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (files.length) onUpload(files);
            }}
          />
        </div>
      </section>
    </PanelPopover>
  );
}
