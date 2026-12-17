import { ArrowDownToLine, ArrowUpToLine, X } from 'lucide-react';
import type React from 'react';
import { TEXT_FONT_SIZE_MAX, TEXT_SCALE_SIZE_MIN } from '@/constants/artworkEditor.constants';
import ArrowDownCenter from '@/assets/icons/ArrowDownCenter';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { ModeButton } from '@/components/artwork/editor/panels/shared';
import {
  isMixed,
  type Mixed,
  mixedNumberProps,
} from '@/components/artwork/editor/panels/shared/mixed';
import { SliderInputField } from '@/components/artwork/editor/panels/shared/SliderInputField';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import IconButton from '@/components/system/IconButton/IconButton';
import type { TextVerticalAlign } from '@makeit-pod/core/artwork/engines/text/types';

interface AdvanceSettingsPopoverProps {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  lineHeight: number | null | Mixed;
  autoLineHeight: number;
  letterSpacing: number | Mixed;
  verticalAlign: TextVerticalAlign | Mixed;
  showLineSpacing: boolean;
  showAffixes: boolean;
  prefix: string | Mixed;
  suffix: string | Mixed;
  showSeparators: boolean;
  betweenCharacters: string | Mixed;
  betweenWords: string | Mixed;
  onBetweenCharactersChange: (value: string) => void;
  onBetweenWordsChange: (value: string) => void;
  scaleText: boolean;
  minSize: number | undefined | Mixed;
  maxSize: number | undefined | Mixed;
  onLineHeightChange: (value: number) => void;
  onLetterSpacingChange: (value: number) => void;
  onVerticalAlignChange: (value: TextVerticalAlign) => void;
  onPrefixChange: (value: string) => void;
  onSuffixChange: (value: string) => void;
  onMinSizeChange: (value: number | undefined) => void;
  onMaxSizeChange: (value: number | undefined) => void;
}

const LINE_HEIGHT_MIN = 1;
const LINE_HEIGHT_MAX = 500;
const LETTER_SPACING_MIN = -100;
const LETTER_SPACING_MAX = 500;
const AFFIX_MAX_LENGTH = 25;
const BOTTOM_TOOLBAR_CLEARANCE = 66;

const sectionClass = 'flex flex-col gap-4 border-t border-(--border-neutral-light) px-4 py-5';
const rowLabelClass = 't12-medium w-24.75 shrink-0 text-(--content-neutral-medium)';
const verticalAlignButtonClass =
  'h-full! rounded-none! border-r border-(--border-neutral-light) last:border-r-0 aria-pressed:bg-(--background-neutral-medium)!';

function optionalSizeProps(value: number | undefined | Mixed) {
  if (isMixed(value)) return mixedNumberProps(value);
  return value === undefined ? { value: null, placeholder: 'Enter size' } : { value };
}

function AffixField({
  label,
  ariaLabel = label,
  value,
  onChange,
}: {
  label: string;
  ariaLabel?: string;
  value: string | Mixed;
  onChange: (value: string) => void;
}): React.ReactElement {
  const mixed = isMixed(value);
  const text = mixed ? '' : value;

  return (
    <div className='flex items-center'>
      <span className={`${rowLabelClass} whitespace-pre-line`}>{label}</span>
      <div className='flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-(--border-neutral-light) px-3 transition-colors focus-within:border-(--border-primary-light-selected) hover:border-(--border-primary-light-hover)'>
        <input
          aria-label={ariaLabel}
          value={text}
          maxLength={AFFIX_MAX_LENGTH}
          placeholder={mixed ? 'Mixed' : 'Enter text'}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => event.stopPropagation()}
          className='t12-regular min-w-0 flex-1 bg-transparent text-(--content-neutral-strong) outline-none placeholder:text-(--content-neutral-medium)'
        />
      </div>
    </div>
  );
}

function SizeField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number | undefined | Mixed;
  disabled: boolean;
  onChange: (value: number | undefined) => void;
}): React.ReactElement {
  return (
    <div className='flex items-center'>
      <span className={rowLabelClass}>{label}</span>
      <LabeledNumberInput
        aria-label={label}
        integerOnly
        allowEmpty
        disabled={disabled}
        {...optionalSizeProps(value)}
        onChange={onChange}
        onClear={value === undefined ? undefined : () => onChange(undefined)}
        min={TEXT_SCALE_SIZE_MIN}
        max={TEXT_FONT_SIZE_MAX}
      />
    </div>
  );
}

export default function AdvanceSettingsPopover({
  isOpen,
  triggerRef,
  onClose,
  lineHeight,
  autoLineHeight,
  letterSpacing,
  verticalAlign,
  showLineSpacing,
  showAffixes,
  prefix,
  suffix,
  showSeparators,
  betweenCharacters,
  betweenWords,
  onBetweenCharactersChange,
  onBetweenWordsChange,
  scaleText,
  minSize,
  maxSize,
  onLineHeightChange,
  onLetterSpacingChange,
  onVerticalAlignChange,
  onPrefixChange,
  onSuffixChange,
  onMinSizeChange,
  onMaxSizeChange,
}: AdvanceSettingsPopoverProps): React.ReactElement {
  const lineHeightValue = isMixed(lineHeight) ? 0 : (lineHeight ?? autoLineHeight);
  const letterSpacingValue = isMixed(letterSpacing) ? 0 : letterSpacing;

  return (
    <PanelPopover
      isOpen={isOpen}
      triggerRef={triggerRef}
      onClose={onClose}
      offsetFromTrigger={0}
      containerPadding={BOTTOM_TOOLBAR_CLEARANCE}
    >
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
          {showLineSpacing ? (
            <SliderInputField
              variant='section'
              label='Line spacing'
              value={lineHeightValue}
              onChange={onLineHeightChange}
              min={LINE_HEIGHT_MIN}
              max={LINE_HEIGHT_MAX}
              unit='%'
            />
          ) : null}
          <SliderInputField
            variant='section'
            label='Letter spacing'
            compact={!showLineSpacing}
            value={letterSpacingValue}
            onChange={onLetterSpacingChange}
            min={LETTER_SPACING_MIN}
            max={LETTER_SPACING_MAX}
            unit='%'
            allowNegative
          />
        </div>

        <div className='flex items-center justify-between gap-6 border-t border-(--border-neutral-light) px-4 py-5'>
          <span className='t12-medium shrink-0 whitespace-nowrap text-(--content-neutral-medium)'>
            Vertical align
          </span>
          <div className='flex h-9 w-32.5 overflow-hidden rounded-xl border border-(--border-neutral-light)'>
            <ModeButton
              ariaLabel='Align text top'
              selected={verticalAlign === 'top'}
              onClick={() => onVerticalAlignChange('top')}
              className={verticalAlignButtonClass}
            >
              <ArrowUpToLine size={16} />
            </ModeButton>
            <ModeButton
              ariaLabel='Align text middle'
              selected={verticalAlign === 'center'}
              onClick={() => onVerticalAlignChange('center')}
              className={verticalAlignButtonClass}
            >
              <ArrowDownCenter className='size-4' />
            </ModeButton>
            <ModeButton
              ariaLabel='Align text bottom'
              selected={verticalAlign === 'bottom'}
              onClick={() => onVerticalAlignChange('bottom')}
              className={verticalAlignButtonClass}
            >
              <ArrowDownToLine size={16} />
            </ModeButton>
          </div>
        </div>

        {showAffixes ? (
          <div className={sectionClass}>
            <AffixField label='Prefix' value={prefix} onChange={onPrefixChange} />
            <AffixField label='Surfix' value={suffix} onChange={onSuffixChange} />
          </div>
        ) : null}

        <div className={sectionClass}>
          <SizeField
            label='Min size'
            value={minSize}
            disabled={scaleText}
            onChange={onMinSizeChange}
          />
          <SizeField
            label='Max size'
            value={maxSize}
            disabled={scaleText}
            onChange={onMaxSizeChange}
          />
          {scaleText ? (
            <p className='t12-regular text-(--content-info-default)'>
              Min and max sizes can only be adjusted in Manual mode.
            </p>
          ) : null}
        </div>
        {showSeparators ? (
          <div className={sectionClass}>
            <AffixField
              label={'Between\ncharacters'}
              ariaLabel='Between characters'
              value={betweenCharacters}
              onChange={onBetweenCharactersChange}
            />
            <AffixField
              label={'Between\nwords'}
              ariaLabel='Between words'
              value={betweenWords}
              onChange={onBetweenWordsChange}
            />
          </div>
        ) : null}
      </section>
    </PanelPopover>
  );
}
