'use client';

import { motion } from 'motion/react';
import { ORDER_TABLE } from '@/constants/homeWorkflow.constant';
import { rectStyle } from '@/utils/homeWorkflow.util';

export function RowHighlight({ row }: { row?: number }) {
  return (
    <motion.div
      aria-hidden
      // mix-blend-multiply rather than a plain overlay: painted over the
      // screenshot it would wash out the text in the row.
      className='absolute rounded-lg bg-(--background-neutral-light) mix-blend-multiply'
      style={rectStyle({ ...ORDER_TABLE, y: ORDER_TABLE.firstRowY, h: ORDER_TABLE.rowH })}
      animate={{ opacity: row === undefined ? 0 : 1, y: `${(row ?? 0) * 100}%` }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
    />
  );
}

/** Ring around the control being operated. */
