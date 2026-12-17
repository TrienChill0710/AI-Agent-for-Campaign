import { Minus, Plus } from 'lucide-react';
import type React from 'react';
import { TEXT_FONT_SIZE_MAX } from '@/constants/artworkEditor.constants';
import { useEffect, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { MIN_TEXT_FONT_SIZE } from '@makeit-pod/core/artwork/engines/text/types';
import { isMixed, type Mixed } from '@/components/artwork/editor/panels/shared/mixed';

interface FontSizeStepperProps {
  value: number | Mixed;
  auto: boolean;
  min?: number;
  max?: number;
  label?: string;
  compact?: boolean;
  onChange: (value: number) => void;
}

const stepButtonClass =
  'flex shrink-0 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) outline-none transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong) disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

export default function FontSizeStepper({
  value,
  auto,
  min = MIN_TEXT_FONT_SIZE,
  max = TEXT_FONT_SIZE_MAX,
  label = 'Font size',
  compact = false,
  onChange,
}: FontSizeStepperProps): React.ReactElement {
  const mixed = isMixed(value);
  const current = mixed ? null : value;
  const [draft, setDraft] = useState(current == null ? '' : String(Math.round(current)));
  // Whether the user typed since the field was last left: only a typed size is applied (and
  // capped), so leaving the field keeps a size set elsewhere, even outside min/max.
  const typedRef = useRef(false);

  useEffect(() => {
    setDraft(current == null ? '' : String(Math.round(current)));
  }, [current]);

  const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next)));

  const commit = () => {
    const typed = typedRef.current;
    typedRef.current = false;
    const parsed = Number(draft);
    if (!typed || draft.trim() === '' || Number.isNaN(parsed)) {
      setDraft(current == null ? '' : String(Math.round(current)));
      return;
    }
    const next = clamp(parsed);
    setDraft(String(next));
    if (next !== current) onChange(next);
  };

  // From a size outside min/max, a step moves toward the range instead of jumping into it.
  const step = (delta: number) => {
    const base = current ?? min;
    const next = Math.round(base + delta);
    onChange(Math.min(Math.max(max, base), Math.max(Math.min(min, base), next)));
  };

  return (
    <div
      className={`flex h-9 shrink-0 items-center rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) ${
        compact ? 'w-22.5 gap-0.5 px-1.75' : 'w-22 justify-between px-1'
      }`}
    >
      <Button
        aria-label={`Decrease ${label.toLowerCase()}`}
        isDisabled={auto || (current != null && current <= min)}
        onPress={() => step(-1)}
        className={`${stepButtonClass} ${compact ? 'size-5' : 'size-6'}`}
      >
        <Minus size={16} />
      </Button>
      {auto ? (
        <span className='t12-regular text-(--content-others-disable)'>Auto</span>
      ) : (
        <input
          aria-label={label}
          inputMode='numeric'
          value={draft}
          placeholder={mixed ? 'Mixed' : undefined}
          onChange={(event) => {
            typedRef.current = true;
            setDraft(event.target.value.replace(/[^0-9]/g, ''));
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className={`t12-regular min-w-0 bg-transparent text-center text-(--content-neutral-strong) outline-none placeholder:text-(--content-neutral-medium) ${
            compact ? 'w-8.5' : 'w-full'
          }`}
        />
      )}
      <Button
        aria-label={`Increase ${label.toLowerCase()}`}
        isDisabled={auto || (current != null && current >= max)}
        onPress={() => step(1)}
        className={`${stepButtonClass} ${compact ? 'size-5' : 'size-6'}`}
      >
        <Plus size={16} />
      </Button>
    </div>
  );
}
