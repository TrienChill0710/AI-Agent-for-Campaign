'use client';

import { motion } from 'motion/react';
import { SEARCH_QUERY, SEARCH_TEXT } from '@/constants/homeWorkflow.constant';
import { rectStyle } from '@/utils/homeWorkflow.util';

export function SearchTyping({ typed }: { typed: number }) {
  return (
    <div
      aria-hidden
      // Opaque background covers the placeholder baked into the screenshot.
      className='absolute flex items-center bg-(--background-common-surface)'
      style={rectStyle(SEARCH_TEXT)}
    >
      <span
        className='whitespace-pre text-[9px]/none text-(--content-neutral-strong)' // design-allow-arbitrary: 9px measured off the illustration, below the t-scale
      >
        {SEARCH_QUERY.slice(0, typed)}
      </span>
      <motion.span
        className='ml-px h-2.75 w-px bg-(--content-neutral-strong)'
        animate={{ opacity: [1, 1, 0, 0] }}
        transition={{ repeat: Number.POSITIVE_INFINITY, duration: 1, times: [0, 0.5, 0.5, 1] }}
      />
    </div>
  );
}

/** Pointer that walks the demo, with a ripple on each click. */
