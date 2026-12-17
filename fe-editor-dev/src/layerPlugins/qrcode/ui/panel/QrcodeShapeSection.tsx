'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import Select, { SelectItem } from '@/components/system/Select/Select';
import type { QrShapeStyle } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { QR_SHAPE_OPTIONS } from './qrcodeStyleOptions';

/**
 * Outline of the whole code. The code has no background, so there is no colour here (the
 * circle's decorative modules use the dot colour).
 */
export default function QrcodeShapeSection({
  value,
  onChange,
}: {
  value: QrShapeStyle;
  onChange: (value: QrShapeStyle) => void;
}): React.ReactElement {
  return (
    <PanelSection title='Shape'>
      <div className='-mx-0.5 px-0.5 pb-1' onPointerDown={stopCanvasPointerDown}>
        <Select
          aria-label='Shape style'
          selectedKey={value}
          onSelectionChange={(key) => onChange(String(key) as QrShapeStyle)}
          className='w-full!'
          triggerClassName='h-9!'
        >
          {QR_SHAPE_OPTIONS.map((option) => (
            <SelectItem key={option.value} id={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
      </div>
    </PanelSection>
  );
}
