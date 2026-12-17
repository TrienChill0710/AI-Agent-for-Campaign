'use client';

import { motion } from 'motion/react';
import { type CONNECTORS, CONNECTOR_DELAYS } from '@/constants/homeWorkflow.constant';
import { at } from '@/utils/homeWorkflow.util';

export function Connector({
  x,
  y,
  w,
  h,
  d,
  index,
}: (typeof CONNECTORS)[number] & { index: number }) {
  const startDelay = CONNECTOR_DELAYS[index] ?? index * 0.25;

  return (
    <svg
      aria-hidden
      className='pointer-events-none absolute'
      style={{ ...at(x, y), width: w, height: h }}
      viewBox={`0 0 ${w} ${h}`}
      fill='none'
    >
      {/* Figma "Connector line": solid #A1A1AA at 1px. The dashed pink path below
          is the travelling pulse and has no counterpart in the static design. */}
      <motion.path
        d={d}
        stroke='var(--content-neutral-light)'
        strokeWidth='1'
        strokeLinejoin='bevel'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: startDelay, ease: 'easeOut' }}
      />
      <motion.path
        d={d}
        stroke='var(--content-primary-default)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeDasharray='4 8'
        initial={{ opacity: 0 }}
        animate={{
          opacity: 1,
          strokeDashoffset: [0, -24],
        }}
        transition={{
          opacity: { duration: 0.3, delay: startDelay },
          strokeDashoffset: {
            repeat: Infinity,
            duration: 1.2,
            ease: 'linear',
          },
        }}
      />
    </svg>
  );
}

/** Shared entrance for every node in the diagram. */
