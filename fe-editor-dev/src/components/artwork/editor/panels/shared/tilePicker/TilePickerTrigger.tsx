'use client';

import type React from 'react';
import { ChevronDown } from 'lucide-react';
import selectStyles from '@/styles/system/Select.module.css';

/**
 * Field that opens a docked QR picker. Same styling as the shared Select trigger, so it
 * matches the other dropdowns in the panel.
 */
export default function TilePickerTrigger({
  ref,
  ariaLabel,
  label,
  startContent,
  valueClassName,
  isOpen,
  onToggle,
}: {
  ref: React.Ref<HTMLButtonElement>;
  ariaLabel: string;
  label: string;
  startContent?: React.ReactNode;
  valueClassName?: string;
  isOpen: boolean;
  onToggle: () => void;
}): React.ReactElement {
  return (
    <div className={`${selectStyles.root} w-full!`} data-open={isOpen || undefined}>
      <button
        ref={ref}
        type='button'
        // The field name plus its value, as the shared Select announces both.
        aria-label={`${ariaLabel}: ${label}`}
        aria-haspopup='dialog'
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`${selectStyles.trigger} h-9!`}
      >
        {startContent ? <span className={selectStyles.startContent}>{startContent}</span> : null}
        <span className={`${selectStyles.value} ${valueClassName ?? ''}`}>{label}</span>
        <ChevronDown size={16} className={selectStyles.chevron} />
      </button>
    </div>
  );
}
