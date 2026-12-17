'use client';

import { motion } from 'motion/react';
import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import { NodeLabel } from './NodeLabel';
import { at, nodeMotion } from '@/utils/homeWorkflow.util';

/** The source image the workflow starts from. Figma: 220x265 at (46, 193). */
export function ArtworkNode() {
  return (
    <motion.figure
      className='absolute flex w-55 flex-col gap-2 will-change-transform'
      style={at(46, 193)}
      {...nodeMotion(0.05)}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <NodeLabel tone='muted'>Your artwork</NodeLabel>
      <div className='group overflow-hidden rounded-xl bg-(--background-common-surface) p-0.75 shadow-(--effect-elevation-bottom-100) transition-shadow duration-200 hover:shadow-md'>
        <Image
          src={HOME_IMAGE.artwork}
          alt='Source artwork before processing'
          width={214}
          height={235}
          className='h-auto w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-102'
          quality={100}
        />
      </div>
    </motion.figure>
  );
}
