'use client';

import { ImageIcon, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

/**
 * Small caption above each node.
 *
 * `accent` marks a step the AI performs, `muted` a plain input. The sparkle
 * only animates on accent labels, so the eye lands on what is being generated.
 */
export function NodeLabel({
  children,
  tone = 'accent',
  animate = false,
}: {
  children: string;
  tone?: 'accent' | 'muted';
  animate?: boolean;
}) {
  const Icon = tone === 'accent' ? Sparkles : ImageIcon;

  return (
    <span
      className={`flex items-center gap-2 t12-medium ${
        tone === 'accent' ? 'text-(--content-primary-default)' : 'text-(--content-neutral-medium)'
      }`}
    >
      {animate && tone === 'accent' ? (
        <motion.span
          animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.18, 0.95, 1] }}
          transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
          className='inline-flex'
        >
          <Icon size={12} />
        </motion.span>
      ) : (
        <Icon size={12} />
      )}
      {children}
    </span>
  );
}
