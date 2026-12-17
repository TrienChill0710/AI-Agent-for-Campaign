'use client';

import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { FIORA_SWAP, fioraSwapMotion, fioraTween, useFioraMotion } from '../motion';
import styles from './Disclosure.module.css';
import { useElementHeight } from './useElementHeight';

const SHIMMER_MS = 1600;

/**
 * One status label. Leaving: drifts up, fades and softens. Entering: rises from
 * just below, fades in and sharpens. Each label carries its own shimmer, with
 * its phase synced to the clock so the sweep runs on unbroken across labels.
 */
function StatusLabel({
  label,
  working,
  reduce,
}: {
  label: string;
  working?: boolean;
  reduce: boolean;
}) {
  const [shimmerDelay] = useState(() => `-${Math.round(performance.now() % SHIMMER_MS)}ms`);
  return (
    <motion.span
      className={[styles.label, working && styles.shimmer].filter(Boolean).join(' ')}
      style={working ? { animationDelay: shimmerDelay } : undefined}
      {...fioraSwapMotion(reduce)}
      aria-live={working ? 'polite' : undefined}
    >
      {label}
    </motion.span>
  );
}

export interface DisclosureProps {
  /** "Thinking", the current step ("Reading the canvas…") or "Worked for 6s" */
  label: string;
  /** Shimmer while the AI is working. */
  working?: boolean;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** Trace items; the row only opens when there is something to show. */
  children?: ReactNode;
  canExpand?: boolean;
  /** Off for the plain "Thinking" state; fades in once there is a step to show. */
  showChevron?: boolean;
}

/**
 * Fiora/Disclosure — reasoning row. The label crossfades when the step changes
 * (both labels share one grid cell, so nothing shifts) and the trace opens with
 * height + opacity.
 */
export function Disclosure({
  label,
  working,
  expanded,
  onExpandedChange,
  children,
  canExpand = true,
  showChevron = true,
}: DisclosureProps) {
  const { d, reduce } = useFioraMotion();
  const isOpen = expanded && canExpand;
  const [traceRef, traceHeight] = useElementHeight<HTMLDivElement>();
  // The trace stays mounted until its close animation ends.
  const [traceMounted, setTraceMounted] = useState(isOpen);
  if (isOpen && !traceMounted) setTraceMounted(true);

  // The row eases to the new label's width instead of snapping, so the
  // chevron glides rather than jumps.
  const measureRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the label changes
  useLayoutEffect(() => {
    if (measureRef.current) setWidth(measureRef.current.offsetWidth);
  }, [label]);

  return (
    <div className={styles.root}>
      <button
        type='button'
        className={styles.row}
        aria-expanded={canExpand ? isOpen : undefined}
        disabled={!canExpand}
        onClick={() => onExpandedChange(!expanded)}
      >
        {/* Both labels share one grid cell, so the swap never shifts layout.
            The row eases to the new width so the chevron glides. */}
        <motion.span
          className={styles.labelStack}
          initial={false}
          animate={width === undefined ? undefined : { width }}
          // Width settles while the old label clears, before the new one is visible,
          // so the incoming text is never cropped.
          transition={fioraTween(FIORA_SWAP.outMs / 1000)}
        >
          <span ref={measureRef} className={styles.measure} aria-hidden='true'>
            {label}
          </span>
          {/* mode='sync': old and new move at the same time. */}
          <AnimatePresence initial={false} mode='sync'>
            <StatusLabel key={label} label={label} working={working} reduce={reduce} />
          </AnimatePresence>
        </motion.span>
        <AnimatePresence initial={false}>
          {showChevron && (
            <motion.span
              key='chevron'
              className={styles.chevronSlot}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fioraTween(d('soft'))}
            >
              <ChevronRight
                size={12}
                aria-hidden='true'
                className={[styles.chevron, isOpen && styles.chevronOpen].filter(Boolean).join(' ')}
              />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      {/* Height animates between measured pixel values, never from 'auto':
          measuring 'auto' on close briefly lays the thread out without the
          trace, and a scroller pinned to the bottom would clamp and jump. */}
      <motion.div
        className={styles.trace}
        initial={false}
        animate={{ height: isOpen ? (traceHeight ?? 0) : 0, opacity: isOpen ? 1 : 0 }}
        transition={fioraTween(d('soft'))}
        onAnimationComplete={() => {
          if (!isOpen) setTraceMounted(false);
        }}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        {(isOpen || traceMounted) && (
          <div ref={traceRef} className={styles.traceInner}>
            {children}
          </div>
        )}
      </motion.div>
    </div>
  );
}

export function TraceItem({ title, detail }: { title: string; detail: string }) {
  return (
    <div className={styles.traceItem}>
      <span className={styles.traceTitle}>{title}</span>
      <span className={styles.traceDetail}>{detail}</span>
    </div>
  );
}
