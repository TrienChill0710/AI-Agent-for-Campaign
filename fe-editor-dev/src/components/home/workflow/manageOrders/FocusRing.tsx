'use client';

import { motion } from 'motion/react';
import type { WorkflowRect } from '@/interfaces/home.interface';
import { rectStyle } from '@/utils/homeWorkflow.util';

export function FocusRing({ rect }: { rect: WorkflowRect }) {
  return (
    <motion.div
      aria-hidden
      className='absolute rounded-lg ring-1 ring-(--content-primary-default)'
      style={rectStyle(rect)}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    />
  );
}

/** Query typed into the search field, one character at a time. */
