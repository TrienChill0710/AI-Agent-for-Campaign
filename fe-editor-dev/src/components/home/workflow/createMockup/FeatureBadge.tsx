'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { FLOAT_IN } from '@/constants/homeWorkflow.constant';
import { at } from '@/utils/homeWorkflow.util';

/** Pill calling out one mockup capability. */
export function FeatureBadge({
  x,
  y,
  delay,
  shadow,
  icon,
  children,
}: {
  x: number;
  y: number;
  delay: number;
  /** Pink elevation for AI-generated results, neutral for plain ones. */
  shadow: 'primary' | 'neutral';
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <motion.div
      className='pointer-events-auto absolute cursor-pointer will-change-transform'
      style={at(x, y)}
      {...FLOAT_IN}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.06, y: -2 }}
    >
      <div
        className={`flex items-center gap-2 rounded-full bg-(--background-common-surface) px-3.5 py-1.5 ${
          shadow === 'primary'
            ? 'shadow-(--shadow-elevation-primary)'
            : 'shadow-(--effect-elevation-bottom-100)'
        }`}
      >
        {icon}
        <span className='whitespace-nowrap t12-medium text-(--content-neutral-strong)'>
          {children}
        </span>
      </div>
    </motion.div>
  );
}
