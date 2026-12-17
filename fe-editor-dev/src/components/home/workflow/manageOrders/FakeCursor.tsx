'use client';

import { motion } from 'motion/react';
import { WORKFLOW_FRAME } from '@/constants/homeWorkflow.constant';
import type { CursorStop } from '@/interfaces/home.interface';

export function FakeCursor({ stop, at: position }: { stop: number; at: CursorStop }) {
  return (
    <motion.div
      aria-hidden
      className='pointer-events-none absolute'
      animate={{
        left: `${(position.x / WORKFLOW_FRAME.w) * 100}%`,
        top: `${(position.y / WORKFLOW_FRAME.h) * 100}%`,
      }}
      transition={{ type: 'spring', stiffness: 90, damping: 18, mass: 0.6 }}
    >
      {position.click && (
        // Keyed by stop so motion replays the ripple at every click.
        <motion.span
          key={`ripple-${stop}`}
          className='absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--background-primary-default)'
          initial={{ scale: 0, opacity: 0.35 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      )}
      <motion.svg
        width='14'
        height='15.4'
        viewBox='0 0 20 22'
        fill='none'
        className='relative drop-shadow-sm'
        animate={{ scale: position.click ? [1, 0.82, 1] : 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <title>Demo cursor</title>
        <path
          d='M1 1L1 17.5L5.2 13.6L8 20.5L11 19.2L8.3 12.6L14 12.4L1 1Z'
          fill='white'
          stroke='var(--content-neutral-strong)'
          strokeWidth='1.4'
          strokeLinejoin='round'
        />
      </motion.svg>
    </motion.div>
  );
}
