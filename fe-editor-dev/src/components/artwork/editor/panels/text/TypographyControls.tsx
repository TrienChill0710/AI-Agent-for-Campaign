'use client';

import type React from 'react';
import { TEXT_FONT_SIZE_MAX } from '@/constants/artworkEditor.constants';
import { useRef, useState } from 'react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { useFontWeightOptions } from '@/hooks/artwork/editor/useFontWeightOptions';
import FontFamilyPicker from './FontFamilyPicker';
import FontSizeIcon from '@/assets/icons/artwork/font-size.svg';
import LetterSpacingIcon from '@/assets/icons/artwork/letter-spacing.svg';
import LineHeightIcon from '@/assets/icons/artwork/line-height.svg';
import { getFontDefaultWeight, isFontWeightAvailable } from '@/constants/artwork.constants';
import { MIN_TEXT_FONT_SIZE } from '@makeit-pod/core/artwork/engines/text/types';
import { MIN_LINE_HEIGHT_PERCENT } from '@makeit-pod/core/artwork/engines/text/lineHeight';
import { getAutoLineHeightPercent } from '@/lib/artwork/textEngine/fonts/autoLineHeight';
import {
  isMixed,
  type Mixed,
  mixedNumberProps,
} from '@/components/artwork/editor/panels/shared/mixed';

export type FontPatch = { family: string; weight?: number };

export function familyChangePatch(
  newFamily: string,
  currentWeight: number,
  preferredWeight?: number,
): FontPatch {
  if (preferredWeight !== undefined && isFontWeightAvailable(newFamily, preferredWeight)) {
    return { family: newFamily, weight: preferredWeight };
  }
  return isFontWeightAvailable(newFamily, currentWeight)
    ? { family: newFamily }
    : { family: newFamily, weight: getFontDefaultWeight(newFamily) };
}

interface TypographyControlsBaseProps {
  family: string;
  familyMixed?: boolean;
  weight: number;
  weightMixed?: boolean;
  onFamilyChange: (patch: FontPatch) => void;
  onWeightChange: (weight: number) => void;
  largeFont?: boolean;
  className?: string;
}

interface TypographyControlsSizeProps {
  sizeDisabled?: boolean;
  sizeMin?: number;
  size: number | Mixed;
  lineHeight: number | null | Mixed;
  letterSpacing: number | Mixed;
  onSizeChange: (value: number) => void;
  onLineHeightChange: (value: number | null) => void;
  onLetterSpacingChange: (value: number) => void;
}

interface TypographyControlsFullProps
  extends TypographyControlsBaseProps,
    TypographyControlsSizeProps {
  variant?: 'full';
}

interface TypographyControlsFontOnlyProps extends TypographyControlsBaseProps {
  variant: 'font-only';
}

interface TypographyControlsTypographyProps
  extends TypographyControlsBaseProps,
    TypographyControlsSizeProps {
  variant: 'typography';
}

export type TypographyControlsProps =
  | TypographyControlsFullProps
  | TypographyControlsFontOnlyProps
  | TypographyControlsTypographyProps;

export default function TypographyControls(props: TypographyControlsProps): React.ReactElement {
  const {
    family,
    familyMixed = false,
    weight,
    weightMixed = false,
    onFamilyChange,
    onWeightChange,
    className = 'flex flex-col gap-2',
    variant = 'full',
    largeFont = false,
  } = props;

  const availableWeightOptions = useFontWeightOptions(family);
  const fullProps = variant === 'full' ? (props as TypographyControlsFullProps) : null;
  const typographyProps =
    variant === 'typography' ? (props as TypographyControlsTypographyProps) : null;
  const sizeProps = fullProps ?? typographyProps;
  const [isLineHeightFocused, setIsLineHeightFocused] = useState(false);
  const isAutoLineHeight = sizeProps?.lineHeight === null;
  const lineHeightDisplay =
    isAutoLineHeight && isLineHeightFocused
      ? String(Math.round(getAutoLineHeightPercent(family, weight)))
      : undefined;
  const lineHeightDirtyRef = useRef(false);
  const handleLineHeightChange = (value: number) => {
    if (isAutoLineHeight && !lineHeightDirtyRef.current) return;
    sizeProps?.onLineHeightChange(value);
  };

  return (
    <div className={className}>
      <FontFamilyPicker
        value={family}
        weight={weight}
        mixed={familyMixed}
        large={largeFont}
        onChange={(newFamily, preferredWeight) =>
          onFamilyChange(familyChangePatch(newFamily, weight, preferredWeight))
        }
      />

      {largeFont ? null : (
        <Select
          aria-label='Font weight'
          selectedKey={weightMixed ? undefined : String(weight)}
          onSelectionChange={(key) => onWeightChange(Number(key))}
          placeholder={weightMixed ? 'Mixed' : 'Weight'}
          className='w-full!'
          triggerClassName='h-9!'
        >
          {availableWeightOptions.map((option) => (
            <SelectItem key={option.value} id={option.value} textValue={option.label}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
      )}

      {sizeProps && (
        <div className='flex items-center gap-1'>
          <LabeledNumberInput
            icon={FontSizeIcon}
            tooltip='Font Size'
            integerOnly
            disabled={sizeProps.sizeDisabled}
            {...mixedNumberProps(sizeProps.size)}
            onChange={sizeProps.onSizeChange}
            min={sizeProps.sizeMin ?? MIN_TEXT_FONT_SIZE}
            max={TEXT_FONT_SIZE_MAX}
          />
          <LabeledNumberInput
            icon={LineHeightIcon}
            tooltip='Line Height'
            placeholder='Auto'
            allowEmpty
            commitOnBlur
            {...mixedNumberProps(sizeProps.lineHeight)}
            displayValue={isMixed(sizeProps.lineHeight) ? '' : lineHeightDisplay}
            onChange={handleLineHeightChange}
            onDisplayChange={() => {
              lineHeightDirtyRef.current = true;
            }}
            onClear={() => sizeProps.onLineHeightChange(null)}
            onFocus={() => setIsLineHeightFocused(true)}
            onBlur={() => {
              setIsLineHeightFocused(false);
              lineHeightDirtyRef.current = false;
            }}
            min={MIN_LINE_HEIGHT_PERCENT}
          />
          <LabeledNumberInput
            icon={LetterSpacingIcon}
            tooltip='Letter Spacing'
            commitOnBlur
            {...mixedNumberProps(sizeProps.letterSpacing)}
            onChange={sizeProps.onLetterSpacingChange}
          />
        </div>
      )}
    </div>
  );
}
