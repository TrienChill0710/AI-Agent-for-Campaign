'use client';

import type React from 'react';
import type { Key } from 'react-aria-components';
import { useMockupEditorStore } from '@/stores/mockup';
import type { BlendingMode, PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import {
  getFrameSizeForPanelSize,
  getPrintAreaPanelFrameSize,
  getStoredWarpBounds,
  resizeWarpedPrintArea,
} from '@/lib/editor/warp/warpBounds';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import { useMultiSelectProperties } from '@/hooks/editor/useMultiSelectProperties';
import Divider from '@/components/common/Divider';
import { AlignmentSection } from './AlignmentSection';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import Slider from '@/components/system/Slider/Slider';
import { blendingModeSections } from './blendingModeOptions';
import type { MixedValue } from '@/stores/mockup/types';

function resizeToPanelSize(pa: PrintAreaData, width: number | null, height: number | null) {
  if (!getStoredWarpBounds(pa)) {
    return { ...pa, width: width ?? pa.width, height: height ?? pa.height };
  }
  const panel = getPrintAreaPanelFrameSize(pa);
  const size = getFrameSizeForPanelSize(pa, width ?? panel.width, height ?? panel.height, 1);
  return resizeWarpedPrintArea(pa, size.width, size.height);
}

/** Number field props: an empty "Mixed" field for a mixed value, so leaving it writes nothing. */
function mixedNumberFieldProps(field: MixedValue<number>) {
  return field.mixed
    ? { value: null, displayValue: '', placeholder: 'Mixed', isMixed: true }
    : { value: field.value ?? null };
}

export const MultiSelectPropertiesPanel: React.FC = () => {
  const multiProps = useMultiSelectProperties();
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const selectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);

  const handleAlign = (type: AlignmentType) => {
    useMockupEditorStore.setState({ alignmentAction: { type, timestamp: Date.now() } });
  };

  const handleOpacityChange = (newOpacity: number | number[]) => {
    const val = Array.isArray(newOpacity) ? newOpacity[0] : newOpacity;
    const ids = selectedPrintAreaIds;
    setPrintAreas((prev) => prev.map((pa) => (ids.includes(pa.id) ? { ...pa, opacity: val } : pa)));
  };

  const handleBlendingModeChange = (key: Key | null) => {
    if (!key) return;
    const mode = key as BlendingMode;
    const ids = selectedPrintAreaIds;
    setPrintAreas((prev) =>
      prev.map((pa) => (ids.includes(pa.id) ? { ...pa, blendingMode: mode } : pa)),
    );
  };

  const handleWidthChange = (w: number) => {
    const ids = selectedPrintAreaIds;
    setPrintAreas((prev) =>
      prev.map((pa) => (ids.includes(pa.id) ? resizeToPanelSize(pa, w, null) : pa)),
    );
  };

  const handleHeightChange = (h: number) => {
    const ids = selectedPrintAreaIds;
    setPrintAreas((prev) =>
      prev.map((pa) => (ids.includes(pa.id) ? resizeToPanelSize(pa, null, h) : pa)),
    );
  };

  const handleRotationChange = (r: number) => {
    const ids = selectedPrintAreaIds;
    const rotation = normalizeRotationDeg(r);
    setPrintAreas((prev) => prev.map((pa) => (ids.includes(pa.id) ? { ...pa, rotation } : pa)));
  };

  if (!multiProps) return null;

  return (
    <div className='flex flex-col gap-5'>
      {/* Transform — W, H, Rotation with Mixed support */}
      <div className='px-3.75'>
        <div className='flex flex-col gap-4'>
          <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>
            Transform
          </p>

          {/* Alignment — applies to group */}
          <AlignmentSection onAlign={handleAlign} showTitle={false} layout='spread' />

          <div className='flex gap-2'>
            <LabeledNumberInput
              label='W'
              {...mixedNumberFieldProps(multiProps.width)}
              onChange={handleWidthChange}
              min={1}
              integerOnly
              tooltip='Width'
            />
            <LabeledNumberInput
              label='H'
              {...mixedNumberFieldProps(multiProps.height)}
              onChange={handleHeightChange}
              min={1}
              integerOnly
              tooltip='Height'
            />
          </div>

          <LabeledNumberInput
            label='R'
            {...mixedNumberFieldProps(multiProps.rotation)}
            onChange={handleRotationChange}
            min={-180}
            max={180}
            integerOnly
            allowNegative
            tooltip='Rotation'
          />
        </div>
      </div>

      <Divider className='-mb-px' />

      {/* Appearances — Opacity & Blending mode with Mixed support */}
      <div className='px-3.75'>
        <div className='flex flex-col gap-4'>
          <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>
            Appearances
          </p>

          <Slider
            label='Opacity'
            value={multiProps.opacity.mixed ? 100 : multiProps.opacity.value}
            onChange={handleOpacityChange}
            minValue={0}
            maxValue={100}
            unit='%'
            className='w-full!'
          />

          <Select
            triggerClassName='h-9!'
            label='Blending mode'
            selectedKey={multiProps.blendingMode.mixed ? null : multiProps.blendingMode.value}
            onSelectionChange={handleBlendingModeChange}
            placeholder={multiProps.blendingMode.mixed ? 'Mixed' : undefined}
            className='w-full! pt-1.5!'
          >
            {blendingModeSections.map((section, idx) => (
              <SelectSection key={idx}>
                {section.items.map((opt) => (
                  <SelectItem key={opt.value} id={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectSection>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
};
