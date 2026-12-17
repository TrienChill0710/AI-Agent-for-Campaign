'use client';

import { ChevronDown, Type } from 'lucide-react';
import FontFamilyPicker from '@/components/artwork/editor/panels/text/FontFamilyPicker';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import styles from '../../Campaign.module.css';
import { detailLabelClass } from './detailStyles';

interface DisplayFontFieldProps {
  value: string;
  onChange: (family: string) => void;
}

export default function DisplayFontField({ value, onChange }: DisplayFontFieldProps) {
  return (
    <div className='flex flex-col gap-2'>
      <span className={detailLabelClass}>Display font</span>
      <FontFamilyPicker
        value={value}
        weight={400}
        onChange={onChange}
        popoverClassName={styles.popover}
        renderTrigger={({ ref, isOpen, toggle }) => (
          <button
            ref={ref}
            type='button'
            aria-label='Display font'
            aria-expanded={isOpen}
            onClick={toggle}
            className={`flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl border bg-(--background-common-inverse) px-3 py-2 text-left transition-colors ${
              isOpen
                ? 'border-(--border-primary-light-selected)'
                : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
            }`}
          >
            <span className='flex min-w-0 flex-1 items-center gap-2'>
              <Type
                size={16}
                className='shrink-0 text-(--content-neutral-strong)'
                aria-hidden='true'
              />
              <span
                className='min-w-0 flex-1 truncate text-(--content-neutral-strong) t20-regular'
                style={{ fontFamily: value }}
              >
                {getFontFamilyLabel(value)}
              </span>
            </span>
            <ChevronDown
              size={16}
              className='shrink-0 text-(--content-neutral-strong)'
              aria-hidden='true'
            />
          </button>
        )}
      />
    </div>
  );
}
