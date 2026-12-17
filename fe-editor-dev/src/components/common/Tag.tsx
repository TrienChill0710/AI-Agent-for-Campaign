'use client';

import { X } from 'lucide-react';

interface TagProps {
  label: string;
  isSelected?: boolean;
  onRemove?: () => void;
  onClick?: () => void;
  className?: string;
}

export default function Tag({ label, isSelected, onRemove, onClick, className = '' }: TagProps) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={
        /* design-allow-arbitrary: 3px/7px Tag chip padding */ `w-max py-0.75 px-1.75 border flex items-center gap-1 rounded-lg transition-colors ${
          isSelected ? 'border-(--border-primary-default)' : 'border-(--border-neutral-light)'
        } ${onClick ? 'cursor-pointer hover:border-(--border-primary-default)' : ''} ${className}`
      }
    >
      <span className='text-xs font-normal leading-4 text-(--content-neutral-strong)'>{label}</span>
      {onRemove && (
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className='hover:opacity-70 cursor-pointer'
        >
          <X size={12} className='font-normal text-(--content-neutral-light)' />
        </button>
      )}
    </Wrapper>
  );
}
