'use client';

import { X } from 'lucide-react';
import type React from 'react';
import { SliderInputField } from '@/components/artwork/editor/panels/shared/SliderInputField';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import IconButton from '@/components/system/IconButton/IconButton';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import { useFontWeightOptions } from '@/hooks/artwork/editor/useFontWeightOptions';
import type { WordsearchConfig } from '@makeit-pod/core/artwork/layers/wordsearch/engine/types';

const LETTER_SPACING_MIN = -50;
const LETTER_SPACING_MAX = 200;

/** "Advance setting": the letter weight and spacing Word Search stores (no line / box options). */
export default function WordsearchAdvancePopover({
  isOpen,
  triggerRef,
  text,
  onClose,
  onChange,
}: {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  text: WordsearchConfig['text'];
  onClose: () => void;
  onChange: (patch: Partial<WordsearchConfig['text']>) => void;
}): React.ReactElement {
  const weights = useFontWeightOptions(getFontFamilyLabel(text.fontFamily));
  return (
    <PanelPopover isOpen={isOpen} triggerRef={triggerRef} onClose={onClose}>
      <section
        aria-label='Advance settings'
        className='panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      >
        <div className='flex items-center justify-between px-4 py-5'>
          <span className='t12-semibold text-(--content-neutral-medium)'>Advance settings</span>
          <IconButton
            size='24'
            icon={<X className='text-(--content-neutral-medium)' />}
            aria-label='Close advance settings'
            onPress={onClose}
            className='rounded-lg!'
          />
        </div>
        <div className='flex flex-col gap-5 border-t border-(--border-neutral-light) px-4 py-5'>
          <Select
            aria-label='Font weight'
            selectedKey={String(text.fontWeight ?? 400)}
            onSelectionChange={(key) => onChange({ fontWeight: Number(key) })}
            className='w-full!'
            triggerClassName='h-9!'
          >
            {weights.map((option) => (
              <SelectItem key={option.value} id={option.value} textValue={option.label}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
          <SliderInputField
            variant='section'
            compact
            label='Letter spacing'
            value={text.letterSpacing ?? 0}
            onChange={(letterSpacing) => onChange({ letterSpacing })}
            min={LETTER_SPACING_MIN}
            max={LETTER_SPACING_MAX}
            unit='%'
            allowNegative
          />
        </div>
      </section>
    </PanelPopover>
  );
}
