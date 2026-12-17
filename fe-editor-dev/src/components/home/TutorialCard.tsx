'use client';

import Image from 'next/image';
import type { Tutorial } from '@/interfaces/home.interface';

interface TutorialCardProps {
  tutorial: Tutorial;
  onPlay?: (tutorial: Tutorial) => void;
}

export default function TutorialCard({ tutorial, onPlay }: TutorialCardProps) {
  return (
    <article className='relative aspect-[9/16] w-70 shrink-0 overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-neutral-light)'>
      <Image src={tutorial.thumbnail} alt='' fill sizes='280px' className='object-cover' />

      <span className='absolute top-4 left-4 rounded-2xl bg-(--background-neutral-light-hover) px-2 py-1 t12-semibold text-(--content-neutral-medium)'>
        {tutorial.duration}
      </span>

      <button
        type='button'
        onClick={() => onPlay?.(tutorial)}
        aria-label={`Xem video: ${tutorial.title}`}
        className='absolute top-1/2 left-1/2 flex h-15.5 w-22 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-(--background-overlay-default) text-[#FBFBFB] transition-colors hover:bg-black/75' // design-allow-arbitrary: play glyph is #FBFBFB in Figma; no token carries that value
      >
        <PlayMark />
      </button>

      <div className='absolute inset-x-2 bottom-2 flex flex-col gap-2 rounded-xl bg-(--background-common-surface) px-3 py-2.5'>
        <h3 className='t16-medium text-(--content-foreground)'>{tutorial.title}</h3>
        <p className='line-clamp-3 t14-regular text-(--content-neutral-medium)'>
          {tutorial.description}
        </p>
      </div>
    </article>
  );
}

function PlayMark() {
  return (
    <svg width='23' height='27' viewBox='0 0 23 27' fill='none' aria-hidden>
      <title>Play</title>
      <path
        d='M22 12.2a1.5 1.5 0 0 1 0 2.6L2.3 26.2A1.5 1.5 0 0 1 0 24.9V2.1A1.5 1.5 0 0 1 2.3.8L22 12.2Z'
        fill='currentColor'
      />
    </svg>
  );
}
