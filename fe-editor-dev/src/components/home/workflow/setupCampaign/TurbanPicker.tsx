'use client';

import { motion, useReducedMotion } from 'motion/react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { HOME_IMAGE } from '@/constants/home.constant';
import {
  HAT_COUNT,
  HAT_CYCLE_MS,
  POPOVER_LAYER,
  WORKFLOW_FRAME,
} from '@/constants/homeWorkflow.constant';
import { at } from '@/utils/homeWorkflow.util';
import { HatHotspot } from './HatHotspot';

/**
 * The personalizer popover, sliding in from the right.
 *
 * The pink ring cycles through the slots on a timer. It runs off setTimeout
 * keyed to the active slot rather than a fixed setInterval, so clicking a slot
 * restarts the countdown from there.
 */
export function TurbanPicker() {
  const [activeHat, setActiveHat] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = setTimeout(() => setActiveHat((activeHat + 1) % HAT_COUNT), HAT_CYCLE_MS);
    return () => clearTimeout(id);
  }, [activeHat, prefersReducedMotion]);

  return (
    <motion.div
      className='pointer-events-auto absolute'
      style={{
        ...at(POPOVER_LAYER.x, POPOVER_LAYER.y),
        width: `${(POPOVER_LAYER.w / WORKFLOW_FRAME.w) * 100}%`,
        height: `${(POPOVER_LAYER.h / WORKFLOW_FRAME.h) * 100}%`,
      }}
      initial={prefersReducedMotion ? false : { x: '38%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28, delay: 0.2 }}
    >
      <Image
        src={HOME_IMAGE.campaignTurbanPopover}
        alt='Accessory picker for personalisation'
        width={POPOVER_LAYER.w}
        height={POPOVER_LAYER.h}
        className='pointer-events-none absolute inset-0 h-full w-full'
        unoptimized
        priority
      />

      {Array.from({ length: HAT_COUNT }).map((_, index) => (
        <HatHotspot
          key={index}
          index={index}
          isActive={activeHat === index}
          onSelect={() => setActiveHat(index)}
        />
      ))}
    </motion.div>
  );
}
