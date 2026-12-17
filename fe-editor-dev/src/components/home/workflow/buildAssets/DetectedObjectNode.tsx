'use client';

import { motion } from 'motion/react';
import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import { NodeLabel } from './NodeLabel';
import { at, nodeMotion } from '@/utils/homeWorkflow.util';

/**
 * What the AI pulled out of the artwork. Figma: 144x168 at (314, 238).
 *
 * Pink elevation rather than the neutral one, matching every other node the
 * AI produces.
 */
export function DetectedObjectNode() {
  return (
    <motion.figure
      className='absolute flex w-36 flex-col gap-2 will-change-transform'
      style={at(314, 238)}
      {...nodeMotion(0.25)}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <NodeLabel animate>Detect object</NodeLabel>
      <div className='group rounded-xl bg-(--background-common-surface) p-0.75 shadow-(--shadow-elevation-primary) transition-all duration-200 hover:shadow-lg'>
        <Image
          src={HOME_IMAGE.detectedObject}
          alt='Object separated from the artwork'
          width={138}
          height={138}
          className='h-auto w-full rounded-[10px] bg-(--background-common-canvas) transition-transform duration-300 group-hover:scale-105' // design-allow-arbitrary: 10px radius = the 12px frame minus its 2px inset
          quality={100}
        />
      </div>
    </motion.figure>
  );
}
