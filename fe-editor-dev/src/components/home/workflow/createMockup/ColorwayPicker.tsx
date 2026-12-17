'use client';

import { motion } from 'motion/react';
import { useState } from 'react';
import { FLOAT_IN } from '@/constants/homeWorkflow.constant';
import { at } from '@/utils/homeWorkflow.util';

const MOCKUP_COLORS = [
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Vintage Black', hex: '#27272A' },
  { name: 'Heather Gray', hex: '#A1A1AA' },
  { name: 'Sand Beige', hex: '#D7C4B7' },
  { name: 'Forest Green', hex: '#3F4E4F' },
];

/** Swatch row for picking the shirt colour. */
export function ColorwayPicker() {
  const [selected, setSelected] = useState(MOCKUP_COLORS[0].name);

  return (
    <motion.div
      className='pointer-events-auto absolute will-change-transform'
      style={at(330, 410)}
      {...FLOAT_IN}
      transition={{ duration: 0.45, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className='flex flex-col gap-1.5 rounded-2xl bg-(--background-common-surface) p-2.5 shadow-(--shadow-elevation-primary)'>
        <span className='px-1 t12-medium text-(--content-neutral-medium)'>Mockup Colorways</span>
        <div className='flex items-center gap-2 px-1'>
          {MOCKUP_COLORS.map((color) => (
            <button
              key={color.name}
              type='button'
              onClick={() => setSelected(color.name)}
              aria-label={`Select ${color.name} color`}
              className={`size-6 cursor-pointer rounded-full border transition-transform duration-150 hover:scale-115 ${
                selected === color.name
                  ? 'border-transparent ring-2 ring-(--content-primary-default) ring-offset-1'
                  : 'border-(--border-neutral-light)'
              }`}
              style={{ backgroundColor: color.hex }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
