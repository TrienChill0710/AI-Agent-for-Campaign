'use client';

import { motion } from 'motion/react';
import { NodeLabel } from './NodeLabel';
import { at, nodeMotion } from '@/utils/homeWorkflow.util';

export function GenerateNode() {
  return (
    <motion.div
      className='absolute flex w-50 flex-col will-change-transform'
      style={at(506, 250)}
      {...nodeMotion(0.5)}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
    >
      <span className='py-2'>
        <NodeLabel animate>Generate clipart(s)</NodeLabel>
      </span>
      <div className='relative overflow-hidden rounded-xl bg-(--background-common-surface) px-3 py-2.5 shadow-(--shadow-elevation-primary) transition-all duration-200 hover:shadow-md'>
        <p className='t14-regular text-(--content-neutral-strong)'>
          Generate 20 new cliparts with the same style
        </p>
        <motion.div
          aria-hidden
          className='pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-(--background-primary-subtle) to-transparent opacity-40'
          animate={{ x: ['-100%', '100%'] }}
          transition={{
            repeat: Number.POSITIVE_INFINITY,
            duration: 2.5,
            ease: 'easeInOut',
            repeatDelay: 1.2,
          }}
        />
      </div>
    </motion.div>
  );
}

/** 3x3 grid of generated results. */
