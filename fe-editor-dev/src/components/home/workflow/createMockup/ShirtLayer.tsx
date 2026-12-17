'use client';

import { motion } from 'motion/react';
import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import { WORKFLOW_FRAME } from '@/constants/homeWorkflow.constant';

/** The shirt photo, drifting gently so the scene does not feel frozen. */
export function ShirtLayer() {
  return (
    <div className='absolute inset-0'>
      <motion.div
        className='relative h-full w-full'
        animate={{ y: [-2.5, 2.5, -2.5] }}
        transition={{ repeat: Number.POSITIVE_INFINITY, duration: 4.2, ease: 'easeInOut' }}
      >
        <Image
          src={HOME_IMAGE.createMockup}
          alt='Mockup editor showing a t-shirt held open by two hands'
          width={WORKFLOW_FRAME.w}
          height={WORKFLOW_FRAME.h}
          className='h-full w-full object-contain'
          priority
          unoptimized
        />
      </motion.div>
    </div>
  );
}
