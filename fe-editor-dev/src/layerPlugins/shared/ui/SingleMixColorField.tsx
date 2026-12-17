'use client';

import type React from 'react';
import MixColorList from '@/components/artwork/editor/panels/shared/MixColorList';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import SegmentedTab, { type SegmentedTabItem } from '@/components/system/SegmentedTab/SegmentedTab';
import { type ColorCycle, ColorMode } from '@makeit-pod/core/artwork/engines/layerKit/color-mode';

const OPAQUE = 100;

/** What the colour control edits: the mode has its own switch. */
export type ColorPatch = Partial<Pick<ColorCycle, 'color' | 'mixColors'>>;

const MODE_TABS: SegmentedTabItem[] = [
  { id: ColorMode.SINGLE, label: 'Single color' },
  { id: ColorMode.MIX, label: 'Mix color' },
];

/** Single | Mix switch of one colour setting. */
export function ColorModeTabs({
  label,
  mode,
  onChange,
}: {
  label: string;
  mode: ColorMode;
  onChange: (mode: ColorMode) => void;
}): React.ReactElement {
  return (
    <SegmentedTab
      aria-label={label}
      fullWidth
      items={MODE_TABS}
      selectedKey={mode}
      onSelectionChange={(key) => onChange(key as ColorMode)}
    />
  );
}

/** The colour control of a setting: one colour, or the list a Mix cycles through. */
export function ColorCycleFields({
  value,
  onChange,
}: {
  value: ColorCycle;
  onChange: (patch: ColorPatch) => void;
}): React.ReactElement {
  if (value.mode === ColorMode.MIX) {
    return (
      <MixColorList colors={value.mixColors} onChange={(mixColors) => onChange({ mixColors })} />
    );
  }
  return (
    <SolidColorPickerField
      color={value.color}
      opacity={OPAQUE}
      onChange={({ color }) => color && onChange({ color })}
    />
  );
}

/** Mode switch above its colour control, for a setting shown as one block. */
export default function SingleMixColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ColorCycle;
  onChange: (patch: Partial<ColorCycle>) => void;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-2'>
      <ColorModeTabs label={label} mode={value.mode} onChange={(mode) => onChange({ mode })} />
      <ColorCycleFields value={value} onChange={onChange} />
    </div>
  );
}
