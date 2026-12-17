'use client';

import { TextAlignCenter, TextAlignEnd, TextAlignStart } from 'lucide-react';
import type React from 'react';
import { ModeButton, PanelSection } from '@/components/artwork/editor/panels/shared';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import FontFamilyPicker from '@/components/artwork/editor/panels/text/FontFamilyPicker';
import FontSizeStepper from '@/components/artwork/editor/panels/text/FontSizeStepper';
import TextSizeModeToggle from '@/components/artwork/editor/panels/text/TextSizeModeToggle';
import { familyChangePatch } from '@/components/artwork/editor/panels/text/TypographyControls';
import { CalFontSizeMode } from '../../data/engine/calendar.enum';
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from '../../data/normalize';
import type { CalendarTextStyle } from '../../data/schema';

const DEFAULT_MANUAL_SIZE = 24;
const OPAQUE = 100;
const ALIGNS = [
  { value: 'start', label: 'Text align left', Icon: TextAlignStart },
  { value: 'center', label: 'Text align center', Icon: TextAlignCenter },
  { value: 'end', label: 'Text align right', Icon: TextAlignEnd },
] as const;

export default function CalendarTextStyleSection({
  title,
  text,
  compact = false,
  onChange,
}: {
  title: string;
  text: CalendarTextStyle;
  compact?: boolean;
  onChange: (patch: Partial<CalendarTextStyle>) => void;
}): React.ReactElement {
  const auto = text.fontSize === CalFontSizeMode.AUTO;
  const weight = text.fontWeight ?? 400;

  return (
    <PanelSection
      title={title}
      action={
        <TextSizeModeToggle
          scaleText={auto}
          onChange={(scale) =>
            onChange({ fontSize: scale ? CalFontSizeMode.AUTO : DEFAULT_MANUAL_SIZE })
          }
        />
      }
    >
      <div
        className={`flex flex-col ${compact ? 'gap-3' : 'gap-4'}`}
        onPointerDown={stopCanvasPointerDown}
      >
        <div className='flex flex-col gap-2'>
          <FontFamilyPicker
            large
            value={text.fontFamily}
            weight={weight}
            onChange={(family, preferredWeight) => {
              const patch = familyChangePatch(family, weight, preferredWeight);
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
              min={MIN_FONT_SIZE}
              max={MAX_FONT_SIZE}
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
                  <Icon size={16} />
                </ModeButton>
              ))}
            </div>
          </div>
        </div>
        <SolidColorPickerField
          color={text.color}
          opacity={OPAQUE}
          solidRow
          onChange={({ color }) => color && onChange({ color })}
        />
      </div>
    </PanelSection>
  );
}
