import { Trash2 } from 'lucide-react';
import type React from 'react';

// ---------------------------------------------------------------------------
// EffectPresetButton — 54×54 preset slot for Wrap/Wave/Distort effect panels.
//
// Two visual variants (from Figma vcGwy2vzC6VpcVLoghRrOE):
//   "border" (Wrap) — no bg, border changes per state
//   "fill"   (Wave) — bg(--background-neutral-light), border appears on state
//
// States:
//   Default  — border(--border-neutral-light) [border variant]
//              or transparent border [fill variant]
//   Hover    — border(--border-primary-hover)
//   Selected — border(--border-brand-strong)
//   Delete   — overlay bg-black/20 + centered trash icon 16px (wrap only)
// ---------------------------------------------------------------------------

export type EffectPresetButtonVariant = 'border' | 'fill';

interface EffectPresetButtonProps {
  variant?: EffectPresetButtonVariant;
  selected?: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onClick?: () => void;
  children: React.ReactNode;
  /** When provided, a delete overlay is shown on hover. */
  onDelete?: () => void;
  deleteLabel?: string;
}

const BUTTON_BASE =
  'group relative flex h-[54px] w-[54px] cursor-pointer items-center justify-center overflow-hidden rounded-lg border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'; // design-allow-arbitrary: 54x54 from Figma design spec

function stateClasses(variant: EffectPresetButtonVariant, selected: boolean): string {
  if (variant === 'fill') {
    return selected
      ? 'bg-(--background-neutral-light) border-(--border-brand-strong)'
      : 'bg-(--background-neutral-light) border-transparent hover:border-(--border-primary-hover)';
  }
  return selected
    ? 'border-(--border-brand-strong)'
    : 'border-(--border-neutral-light) hover:border-(--border-primary-hover)';
}

export default function EffectPresetButton({
  variant = 'border',
  selected = false,
  disabled = false,
  ariaLabel,
  onClick,
  children,
  onDelete,
  deleteLabel,
}: EffectPresetButtonProps): React.ReactElement {
  return (
    <div className='group relative'>
      <button
        type='button'
        aria-label={ariaLabel}
        aria-pressed={selected}
        onClick={onClick}
        disabled={disabled}
        className={`${BUTTON_BASE} ${stateClasses(variant, selected)} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
      >
        {children}
      </button>
      {onDelete && (
        <button
          type='button'
          aria-label={deleteLabel ?? 'Remove'}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className='absolute inset-0 flex cursor-pointer items-center justify-center rounded-lg bg-black/20 opacity-0 transition-opacity group-hover:opacity-100'
        >
          <Trash2 size={16} className='text-white' />
        </button>
      )}
    </div>
  );
}
