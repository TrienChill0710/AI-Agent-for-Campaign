'use client';

import type React from 'react';
import NextImage from 'next/image';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import { Radio } from '@/components/system/RadioGroup/RadioGroup';
import styles from './PersonalizeOptionCard.module.css';

function OptionContent({ label, thumbnail }: { label: string; thumbnail: string }) {
  return (
    <>
      <span className='relative size-12 shrink-0 overflow-hidden rounded-md border border-(--border-neutral-light)'>
        <NextImage src={thumbnail} alt='' fill sizes='48px' unoptimized className='object-cover' />
      </span>
      <span className='t12-semibold min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
        {label}
      </span>
    </>
  );
}

export function PersonalizeCheckboxCard({
  label,
  thumbnail,
  isSelected,
  onChange,
}: {
  label: string;
  thumbnail: string;
  isSelected: boolean;
  onChange: (value: boolean) => void;
}): React.ReactElement {
  return (
    <Checkbox isSelected={isSelected} onChange={onChange} className={styles.card}>
      <OptionContent label={label} thumbnail={thumbnail} />
    </Checkbox>
  );
}

export function PersonalizeRadioCard({
  value,
  label,
  thumbnail,
}: {
  value: string;
  label: string;
  thumbnail: string;
}): React.ReactElement {
  return (
    <Radio value={value} className={styles.card}>
      <OptionContent label={label} thumbnail={thumbnail} />
    </Radio>
  );
}
