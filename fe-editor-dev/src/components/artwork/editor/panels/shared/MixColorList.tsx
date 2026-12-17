'use client';

import { ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import type React from 'react';
import { useRef, useState } from 'react';
import TextColorPickerPanel from '@/components/artwork/editor/panels/text/colorPicker/TextColorPickerPanel';

const PER_ROW = 6;
const UNUSED_GRADIENT = {
  start: { color: '#000000', opacity: 100 },
  end: { color: '#000000', opacity: 100 },
};
const noop = () => {};
const RAINBOW = 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)';

/**
 * Swatches a Mix colour setting cycles through (Word Search highlight, Word Cloud words), with a "+" first that opens the colour
 * panel (the colour picked is added when it closes). Hovering a swatch shows × to remove
 * it, except the last one: there is always at least one colour. Collapsed to `maxRows`
 * rows with Show all / Show less.
 */
export default function MixColorList({
  colors,
  maxRows = 2,
  onChange,
}: {
  colors: string[];
  maxRows?: number;
  onChange: (colors: string[]) => void;
}): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  // The "+" takes the first slot of the first row.
  const collapsedCount = maxRows * PER_ROW - 1;
  const overflow = colors.length > collapsedCount;
  const visible = expanded || !overflow ? colors : colors.slice(0, collapsedCount);

  const closePicker = () => {
    setPickerOpen(false);
    if (pending && !colors.some((c) => c.toLowerCase() === pending.toLowerCase())) {
      onChange([...colors, pending]);
    }
    setPending(null);
  };

  return (
    <div className='flex flex-col items-center gap-3'>
      <div className='grid w-full grid-cols-6 gap-2'>
        <button
          ref={addRef}
          type='button'
          aria-label='Add color'
          onClick={() => setPickerOpen(true)}
          className='flex aspect-square w-full cursor-pointer items-center justify-center rounded-full border border-(--border-neutral-light) text-(--content-neutral-strong)'
          style={{ background: RAINBOW }}
        >
          <span className='flex size-4 items-center justify-center rounded-full bg-(--background-common-inverse)'>
            <Plus size={12} />
          </span>
        </button>
        {visible.map((color, index) => (
          <div key={`${color}-${index}`} className='group relative aspect-square w-full'>
            <div
              role='img'
              aria-label={color}
              className='size-full rounded-full border border-(--border-neutral-light)'
              style={{ backgroundColor: color }}
            />
            {colors.length > 1 ? (
              <button
                type='button'
                aria-label={`Remove ${color}`}
                onClick={() => onChange(colors.filter((_, i) => i !== index))}
                className='absolute -top-0.5 -right-0.5 flex size-4.5 cursor-pointer items-center justify-center rounded-full bg-(--background-common-inverse) text-(--content-neutral-strong) shadow-sm opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100'
              >
                <X size={11} strokeWidth={2.5} />
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {overflow ? (
        <button
          type='button'
          onClick={() => setExpanded((value) => !value)}
          className='t12-medium flex cursor-pointer items-center gap-1 text-(--content-neutral-strong)'
        >
          {expanded ? 'Show less' : 'Show all'}
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      ) : null}
      <TextColorPickerPanel
        isOpen={pickerOpen}
        triggerRef={addRef}
        onClose={closePicker}
        title='Choose color'
        color={{ hex: pending ?? '#EB2F96', alpha: 100 }}
        colorMode='solid'
        gradient={UNUSED_GRADIENT}
        mixed={false}
        onSelectSolid={(next) => setPending(next.hex)}
        onModeChange={noop}
        onGradientChange={noop}
      />
    </div>
  );
}
