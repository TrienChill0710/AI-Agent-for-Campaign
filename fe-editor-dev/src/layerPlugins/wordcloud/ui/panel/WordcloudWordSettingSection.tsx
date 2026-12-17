'use client';

import { ChevronDown, Info } from 'lucide-react';
import type React from 'react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import FontFamilyPicker from '@/components/artwork/editor/panels/text/FontFamilyPicker';
import { familyChangePatch } from '@/components/artwork/editor/panels/text/TypographyControls';
import IconButton from '@/components/system/IconButton/IconButton';
import Select, { SelectItem } from '@/components/system/Select/Select';
import Toggle from '@/components/system/Toggle/Toggle';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import type { WordcloudLayoutPatch } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import {
  DEFAULT_FONT_WEIGHT,
  MAX_WORD_SIZE,
  MAX_WORDS_CAP,
  MIN_WORD_SIZE,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import type { WcDensity } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';
import { WC_DENSITY_TABS, WC_MESSAGES } from './wordcloud-panel-options';

/** Figma `16880:67299`: a label on the left, its 129 px control on the right. */
function SettingRow({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className='flex items-center justify-between gap-2'>
      <span className='t12-medium flex items-center gap-1 text-(--content-neutral-medium)'>
        {label}
      </span>
      <div className='w-32.25 shrink-0'>{children}</div>
    </div>
  );
}

/** A whole-number field, `px` greyed after the value when given. */
function NumberSetting({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (value: number) => void;
}): React.ReactElement {
  return (
    <SettingRow label={label}>
      <LabeledNumberInput
        aria-label={label}
        value={value}
        min={min}
        max={max}
        integerOnly
        commitOnBlur
        revertWhenEmpty
        onChange={onChange}
        suffix={unit ? <span className='text-(--content-neutral-light)'>{unit}</span> : undefined}
        className='h-9 px-3!'
      />
    </SettingRow>
  );
}

const DROPDOWN_TRIGGER =
  'flex h-9 w-full items-center gap-3 rounded-xl border bg-(--background-common-surface) px-3 transition-colors';

/**
 * Font, min / max word size, max words, density and repeat, one row each (Figma
 * `16880:67299`). Every change lays the words out again (same seed). Min never exceeds max:
 * moving one past the other moves both.
 */
export default function WordcloudWordSettingSection({
  config,
  onChange,
}: {
  config: WordcloudConfig;
  onChange: (patch: WordcloudLayoutPatch) => void;
}): React.ReactElement {
  const weight = config.font.weight ?? DEFAULT_FONT_WEIGHT;

  return (
    <PanelSection title='Word setting'>
      <div className='flex flex-col gap-4' onPointerDown={stopCanvasPointerDown}>
        <SettingRow label='Font'>
          <FontFamilyPicker
            large
            value={config.font.family}
            weight={weight}
            onChange={(family, preferredWeight) => {
              const patch = familyChangePatch(family, weight, preferredWeight);
              onChange({ font: { family: patch.family, weight: patch.weight ?? weight } });
            }}
            renderTrigger={({ ref, isOpen, toggle }) => (
              <button
                ref={ref}
                type='button'
                aria-label='Font family'
                aria-expanded={isOpen}
                onClick={toggle}
                className={`${DROPDOWN_TRIGGER} cursor-pointer ${
                  isOpen
                    ? 'border-(--border-primary-light-selected)'
                    : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
                }`}
              >
                <span className='t12-medium flex-1 truncate text-left text-(--content-neutral-medium)'>
                  {getFontFamilyLabel(config.font.family)}
                </span>
                <ChevronDown size={16} className='shrink-0 text-(--content-neutral-medium)' />
              </button>
            )}
          />
        </SettingRow>
        <NumberSetting
          label='Min size'
          unit='px'
          value={config.minSize}
          min={MIN_WORD_SIZE}
          max={MAX_WORD_SIZE}
          onChange={(minSize) => onChange({ minSize, maxSize: Math.max(minSize, config.maxSize) })}
        />
        <NumberSetting
          label='Max size'
          unit='px'
          value={config.maxSize}
          min={MIN_WORD_SIZE}
          max={MAX_WORD_SIZE}
          onChange={(maxSize) => onChange({ maxSize, minSize: Math.min(maxSize, config.minSize) })}
        />
        <NumberSetting
          label='Max words'
          value={config.maxWords}
          min={1}
          max={MAX_WORDS_CAP}
          onChange={(maxWords) => onChange({ maxWords })}
        />
        <SettingRow label='Density'>
          <Select
            aria-label='Density'
            selectedKey={config.density}
            onSelectionChange={(key) => onChange({ density: key as WcDensity })}
            // The system Select is 200 px wide at least: fit the 129 px row control instead.
            className='w-full! min-w-0!'
            triggerClassName='h-9!'
            valueClassName='t12-regular! text-(--content-neutral-medium)!'
          >
            {WC_DENSITY_TABS.map((tab) => (
              <SelectItem key={tab.id} id={tab.id}>
                {tab.label}
              </SelectItem>
            ))}
          </Select>
        </SettingRow>
        <div className='flex items-center justify-between'>
          <span className='t12-medium flex items-center gap-1 text-(--content-neutral-medium)'>
            Repeat word
            {/* A focusable trigger: hover and keyboard focus both open the tooltip. */}
            <IconButton
              size='16'
              icon={<Info size={12} aria-hidden />}
              tooltip={WC_MESSAGES.repeatTooltip}
            />
          </span>
          <Toggle
            aria-label='Repeat'
            isSelected={config.repeat}
            onChange={(repeat) => onChange({ repeat })}
          />
        </div>
      </div>
    </PanelSection>
  );
}
