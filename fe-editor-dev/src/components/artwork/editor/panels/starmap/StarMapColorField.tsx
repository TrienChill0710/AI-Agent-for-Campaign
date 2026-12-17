'use client';

import type React from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import TextColorPickerPanel from '@/components/artwork/editor/panels/text/colorPicker/TextColorPickerPanel';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type {
  StarMapBackgroundMode,
  StarMapGradient,
} from '@makeit-pod/core/artwork/layers/starmap/engine/types';

const NO_GRADIENT: StarMapGradient = {
  start: { color: '#000000', opacity: 100 },
  end: { color: '#000000', opacity: 100 },
};

/** A fill that may be a gradient: the spec's Choose color offers Solid / Gradient. */
export interface StarMapFillControl {
  mode: StarMapBackgroundMode;
  gradient: StarMapGradient;
  onModeChange: (mode: StarMapBackgroundMode) => void;
  onGradientChange: (gradient: StarMapGradient) => void;
}

const gradientCss = ({ start, end }: StarMapGradient) =>
  `linear-gradient(90deg, ${start.color}, ${end.color})`;

// `scrollIntoView` also scrolls the editor's `overflow: hidden` frames and shifts the whole
// page; only the panel's own scroll area may move.
function revealInScrollParent(element: HTMLElement): void {
  let parent = element.parentElement;
  while (parent && !/(auto|scroll)/.test(getComputedStyle(parent).overflowY)) {
    parent = parent.parentElement;
  }
  if (!parent) return;
  const box = element.getBoundingClientRect();
  const view = parent.getBoundingClientRect();
  if (box.top < view.top) parent.scrollTop -= view.top - box.top;
  else if (box.bottom > view.bottom) parent.scrollTop += box.bottom - view.bottom;
}

const PICKER_OPENED = 'starmap-color-picker-opened';

export default function StarMapColorField({
  label,
  hex,
  opacity = 100,
  mixed = false,
  className = 'w-full',
  fill,
  beside,
  onChange,
}: {
  label: string;
  hex: string;
  opacity?: number;
  mixed?: boolean;
  className?: string;
  /** Without it the field is solid only. */
  fill?: StarMapFillControl;
  /** The box Choose color opens beside, instead of over; the field's own left edge when omitted. */
  beside?: React.RefObject<HTMLElement | null>;
  onChange: (color: ArtworkColor) => void;
}): React.ReactElement {
  const gradient = fill?.mode === 'gradient' ? fill.gradient : null;
  const swatchStyle: React.CSSProperties | undefined = mixed
    ? undefined
    : gradient
      ? { backgroundImage: gradientCss(gradient) }
      : { backgroundColor: hex };
  const [isOpen, setIsOpen] = useState(false);
  const [pickerOffset, setPickerOffset] = useState(0);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const pickerId = useId();

  // Only one Choose color at a time: inside Edit style, a click on another row is not
  // "outside" the open picker, so the picker this field opened would stay up.
  useEffect(() => {
    if (!isOpen) return;
    const onOpened = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== pickerId) setIsOpen(false);
    };
    window.addEventListener(PICKER_OPENED, onOpened);
    return () => window.removeEventListener(PICKER_OPENED, onOpened);
  }, [isOpen, pickerId]);

  return (
    <>
      <button
        ref={anchorRef}
        type='button'
        aria-label={`${label} color`}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (anchorRef.current) revealInScrollParent(anchorRef.current);
          requestAnimationFrame(() => {
            const field = anchorRef.current?.getBoundingClientRect();
            const box = beside?.current?.getBoundingClientRect();
            setPickerOffset(field && box ? Math.max(0, field.left - box.left) : 0);
            window.dispatchEvent(new CustomEvent(PICKER_OPENED, { detail: pickerId }));
            setIsOpen(true);
          });
        }}
        className={`flex h-9 ${className} cursor-pointer items-center gap-2 rounded-xl border px-2.75 outline-none transition-colors ${
          isOpen
            ? 'border-(--border-primary-light-selected)'
            : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
        }`}
      >
        <div className='size-5 shrink-0 rounded-full border border-black/10' style={swatchStyle} />
        <div className='t12-regular flex items-center gap-1 text-(--content-neutral-strong)'>
          {mixed ? (
            <span className='text-(--content-neutral-medium)'>Mixed</span>
          ) : gradient ? (
            <span>Gradient</span>
          ) : (
            <>
              <span>#</span>
              <span>{hex.replace('#', '').toUpperCase()}</span>
            </>
          )}
        </div>
      </button>
      <TextColorPickerPanel
        isOpen={isOpen}
        triggerRef={anchorRef}
        onClose={() => setIsOpen(false)}
        title='Choose color'
        matchPanelHeight
        offsetFromTrigger={pickerOffset}
        color={{ hex, alpha: opacity }}
        allowGradient={Boolean(fill)}
        colorMode={fill?.mode ?? 'solid'}
        gradient={fill?.gradient ?? NO_GRADIENT}
        mixed={mixed}
        onSelectSolid={onChange}
        onModeChange={(mode) => fill?.onModeChange(mode)}
        onGradientChange={(gradient) => fill?.onGradientChange(gradient)}
      />
    </>
  );
}
