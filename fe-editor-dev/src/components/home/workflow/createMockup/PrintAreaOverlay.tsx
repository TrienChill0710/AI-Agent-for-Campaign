'use client';

import { motion } from 'motion/react';

/** Dashed print area over the chest, with corner marks and a scanning line. */
export function PrintAreaOverlay() {
  const corners = [
    '-top-1 -left-1 border-t-2 border-l-2',
    '-top-1 -right-1 border-t-2 border-r-2',
    '-bottom-1 -left-1 border-b-2 border-l-2',
    '-bottom-1 -right-1 border-b-2 border-r-2',
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className='pointer-events-none absolute rounded-lg border border-(--border-primary-default)/60 border-dashed'
      style={{ left: '53.6%', top: '33.8%', width: '15.8%', height: '37.8%' }}
    >
      {corners.map((corner) => (
        <span
          key={corner}
          className={`absolute size-2 border-(--border-primary-default) ${corner}`}
        />
      ))}

      <motion.div
        aria-hidden
        className='absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-(--content-primary-default) to-transparent opacity-80'
        animate={{ top: ['2%', '96%', '2%'] }}
        transition={{
          repeat: Number.POSITIVE_INFINITY,
          duration: 3.2,
          ease: 'easeInOut',
          delay: 0.6,
        }}
      />
    </motion.div>
  );
}
