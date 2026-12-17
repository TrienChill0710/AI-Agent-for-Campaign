'use client';

import type React from 'react';

interface PerspectivePanelProps {
  isOpen: boolean;
  onReset: () => void;
}

export const PerspectivePanel: React.FC<PerspectivePanelProps> = ({ isOpen, onReset }) => {
  if (!isOpen) return null;

  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-center justify-between'>
        <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>
          Perspective
        </p>
        <button
          type='button'
          onClick={onReset}
          className='text-xs font-medium text-(--content-primary-default) hover:opacity-80 transition-opacity cursor-pointer'
        >
          Reset
        </button>
      </div>

      <p className='text-xs leading-5 text-(--content-neutral-medium)'>
        Drag the corner handles directly on the canvas to match the mockup perspective.
      </p>
    </div>
  );
};
