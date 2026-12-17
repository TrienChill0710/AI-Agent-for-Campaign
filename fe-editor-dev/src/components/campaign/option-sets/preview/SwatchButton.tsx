import classNames from 'classnames';
import type { ReactNode } from 'react';

interface SwatchButtonProps {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  children: ReactNode;
}

export default function SwatchButton({ label, isSelected, onPress, children }: SwatchButtonProps) {
  return (
    <button
      type='button'
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onPress}
      className={classNames(
        'flex border-2 size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-(--background-common-surface) p-2 transition-colors',
        isSelected
          ? 'border-(--border-neutral-strong)'
          : 'border-(--border-common-card-on-surface) hover:border-(--border-neutral-medium)',
      )}
    >
      {children}
    </button>
  );
}
