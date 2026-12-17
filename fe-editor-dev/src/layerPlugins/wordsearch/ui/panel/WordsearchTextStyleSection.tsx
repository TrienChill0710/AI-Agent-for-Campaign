'use client';

import { TextAlignCenter, TextAlignEnd, TextAlignStart } from 'lucide-react';
import type React from 'react';
import { useRef, useState } from 'react';
import { ModeButton, PanelSection } from '@/components/artwork/editor/panels/shared';
import FontFamilyPicker from '@/components/artwork/editor/panels/text/FontFamilyPicker';
import FontSizeStepper from '@/components/artwork/editor/panels/text/FontSizeStepper';
import TextSizeModeToggle from '@/components/artwork/editor/panels/text/TextSizeModeToggle';
import { familyChangePatch } from '@/components/artwork/editor/panels/text/TypographyControls';
import Button from '@/components/system/Button/Button';
import type { WordsearchConfig } from '@makeit-pod/core/artwork/layers/wordsearch/engine/types';
import { WsFontSizeMode } from '@makeit-pod/core/artwork/layers/wordsearch/engine/wordsearch.enum';
import WordsearchAdvancePopover from './WordsearchAdvancePopover';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';

const DEFAULT_MANUAL_SIZE = 16;
const ALIGNS = [
  { value: 'start', label: 'Text align left', Icon: TextAlignStart },
  { value: 'center', label: 'Text align center', Icon: TextAlignCenter },
  { value: 'end', label: 'Text align right', Icon: TextAlignEnd },
] as const;

/** Font (with the shared upload flow), Auto | manual size, alignment, weight / spacing. */
export default function WordsearchTextStyleSection({
  text,
  onChange,
}: {
  text: WordsearchConfig['text'];
  onChange: (patch: Partial<WordsearchConfig['text']>) => void;
}): React.ReactElement {
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const advanceRef = useRef<HTMLDivElement>(null);
  const auto = text.fontSize === WsFontSizeMode.AUTO;

  return (
    <PanelSection
      title='Text style'
      action={
        <TextSizeModeToggle
          scaleText={auto}
          onChange={(scale) =>
            onChange({ fontSize: scale ? WsFontSizeMode.AUTO : DEFAULT_MANUAL_SIZE })
          }
        />
      }
    >
      <div className='flex flex-col gap-3' onPointerDown={stopCanvasPointerDown}>
        <FontFamilyPicker
          large
          value={text.fontFamily}
          weight={text.fontWeight ?? 400}
          onChange={(family, preferredWeight) => {
            const patch = familyChangePatch(family, text.fontWeight ?? 400, preferredWeight);
            onChange({
              fontFamily: patch.family,
              ...(patch.weight !== undefined ? { fontWeight: patch.weight } : {}),
            });
          }}
        />
        <div className='flex items-center gap-2'>
          <FontSizeStepper
            value={auto ? DEFAULT_MANUAL_SIZE : (text.fontSize as number)}
            auto={auto}
            onChange={(fontSize) => onChange({ fontSize })}
          />
          <div className='flex h-9 flex-1 overflow-hidden rounded-xl border border-(--border-neutral-light)'>
            {ALIGNS.map(({ value, label, Icon }) => (
              <ModeButton
                key={value}
                ariaLabel={label}
                selected={text.align === value}
                onClick={() => onChange({ align: value })}
                className='h-full! rounded-none! border-r border-(--border-neutral-light) last:border-r-0'
              >
                <Icon size={13} />
              </ModeButton>
            ))}
          </div>
        </div>
        <div ref={advanceRef}>
          <Button
            variant='outline'
            color='neutral'
            size='medium'
            onPress={() => setAdvanceOpen((open) => !open)}
            wrapperClassName='w-full'
            className='w-full!'
          >
            Advance setting
          </Button>
        </div>
        <WordsearchAdvancePopover
          isOpen={advanceOpen}
          triggerRef={advanceRef}
          text={text}
          onClose={() => setAdvanceOpen(false)}
          onChange={onChange}
        />
      </div>
    </PanelSection>
  );
}
