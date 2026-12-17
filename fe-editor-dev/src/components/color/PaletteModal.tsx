'use client';

import { Plus, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ColorPickerModal } from '@/components/editor/panels/ColorPickerModal';
import { LIBRARY_NAME_MAX_LENGTH, NEW_SWATCH_COLOR } from '@/constants/assets.constant';
import { recentColors } from '@/constants/recentColors.constant';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import { withCount } from '@/utils/assetSearch.util';
import { SWATCH_CHECKER, swatchBackdrop } from '@/utils/swatch.util';

export interface PaletteColor {
  id: string;
  hex: string;
  opacity: number;
  name?: string;
}

interface PaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (name: string, colors: PaletteColor[]) => void | Promise<void>;
  /** Adding to a palette that exists: its name is shown, not edited. */
  title?: string;
}

/** The picker's width (w-60) and the room kept between it and the list's scroll thumb. */
const PICKER_WIDTH = 240;
const PICKER_EDGE_GAP = 12;
const PICKER_OFFSET = 12;
const VIEWPORT_MARGIN = 16;

const SWATCH_RING_IDLE =
  'inset-ring-2 inset-ring-(--color-black-alpha-100) group-hover:inset-ring-0 group-hover:ring-2 group-hover:ring-(--border-primary-default)';
const SWATCH_RING_ACTIVE = 'ring-2 ring-(--border-primary-default)';

export default function PaletteModal({ isOpen, onClose, onSave, title }: PaletteModalProps) {
  const [name, setName] = useState('');
  const [colors, setColors] = useState<PaletteColor[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const savingRef = useRef(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [listEdges, setListEdges] = useState({ top: false, bottom: false });
  const colorCount = useRef(0);
  const activeColor = colors.find((color) => color.id === activeId);
  const [pickerPosition, setPickerPosition] = useState<{ left: number; top: number } | null>(null);

  // The colours scroll inside a fixed box, which would clip a picker hanging off a swatch,
  // so the picker sits in the modal's frame and is placed under its swatch.
  const placePicker = useCallback(() => {
    const frame = frameRef.current;
    const swatch = frame?.querySelector<HTMLElement>('[data-active-swatch="true"]');
    if (!frame || !swatch) return setPickerPosition(null);
    const frameBox = frame.getBoundingClientRect();
    const swatchBox = swatch.getBoundingClientRect();
    // The app draws its scroll thumb along the list's right edge, above everything, so the
    // picker stays inside that edge rather than hanging past it.
    const listRight = listRef.current?.getBoundingClientRect().right ?? frameBox.right;
    const left = Math.min(swatchBox.left, listRight - PICKER_WIDTH - PICKER_EDGE_GAP);
    const height = pickerRef.current?.offsetHeight ?? 0;
    const below = swatchBox.bottom + PICKER_OFFSET;
    const above = swatchBox.top - PICKER_OFFSET - height;
    const maxTop = window.innerHeight - VIEWPORT_MARGIN - height;
    const top =
      below <= maxTop
        ? below
        : above >= VIEWPORT_MARGIN
          ? above
          : Math.max(VIEWPORT_MARGIN, maxTop);
    setPickerPosition({
      left: Math.max(0, left - frameBox.left),
      top: top - frameBox.top,
    });
  }, []);

  const updateListEdges = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    setListEdges({
      top: list.scrollTop > 0,
      bottom: list.scrollTop + list.clientHeight < list.scrollHeight - 1,
    });
  }, []);

  useLayoutEffect(() => {
    if (activeId === null) return setPickerPosition(null);
    placePicker();
  }, [activeId, placePicker]);

  // Once the rows are full, a colour added at the end scrolls the list up to show it.
  useEffect(() => {
    if (colors.length > colorCount.current) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
    colorCount.current = colors.length;
    updateListEdges();
  }, [colors.length, updateListEdges]);

  useEffect(() => {
    if (activeId === null) return;
    const handle = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setActiveId(null);
    };
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  }, [activeId]);

  // What was picked is not kept once the modal closes.
  useEffect(() => {
    if (isOpen) return;
    setName('');
    setColors([]);
    setActiveId(null);
    setIsLeaveOpen(false);
  }, [isOpen]);

  // Closing with unsaved colours asks first (X, a click outside, or Esc).
  const requestClose = () => (colors.length ? setIsLeaveOpen(true) : onClose());

  const addColor = () => {
    const next = { id: crypto.randomUUID(), hex: NEW_SWATCH_COLOR, opacity: 100 };
    setColors((current) => [...current, next]);
    setActiveId(next.id);
  };

  const removeColor = (id: string) => {
    setColors((current) => current.filter((color) => color.id !== id));
    setActiveId((current) => (current === id ? null : current));
  };

  // A click anywhere outside the open picker closes it, as on the palette page; a swatch
  // click is left to its own toggle, so it can switch the picker to that colour instead.
  useEffect(() => {
    if (activeId === null) return;
    const handle = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-color-picker-modal]')) return;
      if (target.closest('button[aria-label^="Edit #"]')) return;
      setActiveId(null);
    };
    document.addEventListener('pointerdown', handle);
    return () => document.removeEventListener('pointerdown', handle);
  }, [activeId]);

  const patchColor = (id: string, patch: Partial<PaletteColor>) =>
    setColors((current) =>
      current.map((color) => (color.id === id ? { ...color, ...patch } : color)),
    );

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => !open && requestClose()}
      width={900}
      modalClassName='rounded-2xl! overflow-visible!'
    >
      <Dialog.Content aria-label='New collection' overflow='visible'>
        <div ref={frameRef} className='relative'>
          <div className='flex items-center gap-4 py-4 pr-2 pl-6'>
            {title !== undefined ? (
              <h2 className='m-0 min-w-0 flex-1 truncate t24-semibold text-(--content-neutral-strong)'>
                {title}
              </h2>
            ) : (
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                onBlur={() => !name.trim() && setName('')}
                maxLength={LIBRARY_NAME_MAX_LENGTH}
                placeholder='Untitled Collection'
                aria-label='Collection name'
                className='min-w-0 flex-1 bg-transparent t24-semibold text-(--content-neutral-strong) outline-none placeholder:text-(--content-neutral-light)'
              />
            )}
            <button
              type='button'
              onClick={requestClose}
              aria-label='Close'
              className='flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
            >
              <X size={24} />
            </button>
          </div>

          <div className='flex flex-col gap-2 px-6 pb-4'>
            <p className='t12-medium text-(--content-neutral-medium)'>
              {withCount(colors.length, 'color')} created
            </p>

            <div
              ref={listRef}
              onScroll={() => {
                placePicker();
                updateListEdges();
              }}
              className='flex h-70 snap-y snap-mandatory flex-wrap content-start gap-x-4 gap-y-2 overflow-y-auto'
              style={{ maskImage: listFade(listEdges) }}
            >
              {colors.map((color) => (
                <div
                  key={color.id}
                  className='group relative flex w-26 snap-start flex-col items-center gap-3 p-4'
                >
                  <button
                    type='button'
                    onClick={() => setActiveId(color.id === activeId ? null : color.id)}
                    aria-label={`Edit ${color.hex}`}
                    data-active-swatch={activeId === color.id}
                    className={`size-18 cursor-pointer rounded-full ${
                      activeId === color.id ? SWATCH_RING_ACTIVE : SWATCH_RING_IDLE
                    }`}
                    style={{ background: swatchBackdrop(color, SWATCH_CHECKER) }}
                  />

                  <input
                    value={color.name ?? color.hex}
                    onChange={(event) => patchColor(color.id, { name: event.target.value })}
                    aria-label={`Name for ${color.hex}`}
                    className='w-full bg-transparent text-center t14-medium text-(--content-neutral-strong) outline-none'
                  />

                  <button
                    type='button'
                    onClick={() => removeColor(color.id)}
                    aria-label={`Remove ${color.hex}`}
                    className='invisible absolute top-2 right-0.5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-(--background-neutral-light) text-(--content-neutral-medium) transition-colors group-hover:visible hover:bg-(--background-neutral-light-hover)'
                  >
                    <X size={20} />
                  </button>
                </div>
              ))}

              <button
                type='button'
                onClick={addColor}
                className='group flex w-26 cursor-pointer snap-start flex-col items-center gap-3 p-4 text-(--content-neutral-medium) hover:text-(--content-primary-default)'
              >
                <span className='flex size-18 items-center justify-center rounded-full border-2 border-(--border-neutral-medium) border-dashed group-hover:border-(--border-primary-default)'>
                  <Plus size={24} />
                </span>
                <span className='t14-medium'>New color</span>
              </button>
            </div>
          </div>

          <div className='flex justify-end border-(--border-neutral-light) border-t px-6 py-5'>
            <Button
              variant='fill'
              color='primary'
              size='medium'
              onPress={async () => {
                if (savingRef.current) return;
                savingRef.current = true;
                setIsSaving(true);
                try {
                  await onSave?.(name.trim() || 'Untitled Collection', colors);
                } finally {
                  savingRef.current = false;
                  setIsSaving(false);
                }
              }}
              isDisabled={colors.length === 0 || isSaving}
              className='w-30!'
            >
              Save
            </Button>
          </div>
          {activeColor && (
            <div
              ref={pickerRef}
              className='absolute z-50'
              style={
                pickerPosition
                  ? { left: pickerPosition.left, top: pickerPosition.top }
                  : { left: 0, top: 0, visibility: 'hidden' }
              }
            >
              <ColorPickerModal
                embedded
                embeddedClassName='flex w-60 flex-col gap-4 rounded-2xl border border-(--border-neutral-medium) bg-(--background-common-surface) p-3 shadow-(--effect-elevation-bottom-200)'
                solidOnly
                strictHex
                recentColors={recentColors}
                color={activeColor.hex}
                opacity={activeColor.opacity}
                onColorChange={(hex) => patchColor(activeColor.id, { hex })}
                onOpacityChange={(opacity) => patchColor(activeColor.id, { opacity })}
                onClose={() => setActiveId(null)}
              />
            </div>
          )}
        </div>
      </Dialog.Content>

      <Dialog.Root
        isOpen={isLeaveOpen}
        onOpenChange={(open) => !open && setIsLeaveOpen(false)}
        width={522}
        isDismissable={false}
      >
        <Dialog.Content aria-label='Leave without saving'>
          <Dialog.Body>
            <div className='flex flex-col gap-4 p-6'>
              <div className='t24-semibold text-(--content-neutral-strong)'>
                Leave without saving?
              </div>
              <p className='text-sm font-normal text-(--content-neutral-medium)'>
                Your colors haven&rsquo;t been saved yet. If you leave now, they&rsquo;ll be lost.
                Are you sure you want to leave?
              </p>
            </div>
          </Dialog.Body>
          <Dialog.Footer className='border-t-0! pt-0! gap-3!'>
            <Button
              variant='fill'
              color='primary'
              size='small'
              onPress={() => setIsLeaveOpen(false)}
            >
              Keep creating
            </Button>
            <Button
              variant='outline'
              color='neutral'
              size='small'
              onPress={() => {
                setIsLeaveOpen(false);
                onClose();
              }}
            >
              Leave
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </Dialog.Root>
  );
}

const FADE = '48px';
const listFade = ({ top, bottom }: { top: boolean; bottom: boolean }) =>
  top || bottom
    ? `linear-gradient(to bottom, ${top ? 'transparent' : 'black'}, black ${FADE}, black calc(100% - ${FADE}), ${bottom ? 'transparent' : 'black'})`
    : undefined;
