'use client';

import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { ARROW } from '@/constants/homeWorkflow.constant';
import type { Step } from '@/interfaces/home.interface';

/**
 * Circle that opens the feature.
 *
 * Rendered as a plain span when the step has no destination yet: the design
 * still shows the arrow, it just must not look clickable.
 */
export function StepArrow({ step }: { step: Step }) {
  return (
    <motion.span
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {step.href ? (
        <Link
          href={step.href}
          aria-label={`Open ${step.label}`}
          className={`${ARROW} transition-transform duration-150 hover:scale-105`}
        >
          <ArrowRight size={20} />
        </Link>
      ) : (
        <span aria-hidden className={ARROW}>
          <ArrowRight size={20} />
        </span>
      )}
    </motion.span>
  );
}
