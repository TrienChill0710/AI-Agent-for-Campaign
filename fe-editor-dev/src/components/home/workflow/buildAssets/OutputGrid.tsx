'use client';

import { motion } from 'motion/react';
import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import { NodeLabel } from './NodeLabel';
import { at, nodeMotion } from '@/utils/homeWorkflow.util';

export function OutputGrid() {
  return (
    <motion.div
      className='absolute flex w-84 flex-col gap-2 will-change-transform'
      style={at(758, 102)}
      {...nodeMotion(0.75)}
    >
      <NodeLabel animate>Output images</NodeLabel>
      <ul className='grid grid-cols-3 gap-1 rounded-2xl bg-(--background-common-surface) p-2 shadow-(--shadow-elevation-primary)'>
        {HOME_IMAGE.outputs.map((src, index) => (
          <motion.li
            key={src}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, delay: 0.85 + index * 0.03, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ scale: 1.08, zIndex: 10, transition: { duration: 0.15 } }}
            className='relative aspect-square cursor-pointer overflow-hidden rounded-xl bg-(--background-common-canvas) shadow-xs transition-shadow duration-200 hover:shadow-md'
          >
            <Image
              src={src}
              alt={`Generated clipart ${index + 1}`}
              fill
              sizes='104px'
              className='object-cover'
              quality={100}
            />
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}
