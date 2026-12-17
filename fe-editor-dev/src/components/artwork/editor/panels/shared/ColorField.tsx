'use client';

import type React from 'react';

export default function ColorField({
  ref,
  hex,
  opacity,
  active,
  onOpen,
  gradient,
  solidRow = false,
}: {
  ref: React.Ref<HTMLDivElement>;
  hex: string;
  opacity: number;
  active: boolean;
  onOpen: () => void;
  gradient?: { start: string; end: string };
  solidRow?: boolean;
}): React.ReactElement {
  const isGradient = gradient != null;

  return (
    <div
      ref={ref}
      className={`flex items-center gap-3 rounded-xl border ${solidRow ? 'px-3' : 'px-2'} py-2 cursor-pointer transition-colors ${
        active ? 'border-(--border-primary-light-selected)' : 'border-(--border-neutral-light)'
      }`}
      onClick={onOpen}
    >
      <div className='flex items-center gap-2 flex-1'>
        <div
          className='w-5 h-5 rounded-full shrink-0 border border-(--border-neutral-light)'
          style={
            isGradient
              ? { background: `linear-gradient(to right, ${gradient.start}, ${gradient.end})` }
              : { backgroundColor: hex }
          }
        />
        <div
          className={`flex items-center text-(--content-neutral-strong) ${solidRow ? 't12-regular gap-1' : 'gap-0.5 text-sm font-normal'}`}
        >
          {isGradient ? (
            <span>Gradient</span>
          ) : (
            <>
              <span>#</span>
              <span>{hex.replace('#', '').toUpperCase()}</span>
            </>
          )}
        </div>
      </div>
      {!isGradient && !solidRow ? (
        <>
          <div className='w-px h-5 bg-(--border-neutral-light)' />
          <div className='flex items-center gap-0'>
            <span className='text-sm font-normal text-(--content-neutral-medium)'>{opacity}%</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
