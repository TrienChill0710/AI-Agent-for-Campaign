'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import ColorField from '@/components/artwork/editor/panels/shared/ColorField';
import TextColorPickerPanel from '@/components/artwork/editor/panels/text/colorPicker/TextColorPickerPanel';

// The picker runs solid-only (a title hides the gradient switcher), so these never change.
const UNUSED_GRADIENT = {
  start: { color: '#000000', opacity: 100 },
  end: { color: '#000000', opacity: 100 },
};
const noop = () => {};

/**
 * Solid colour row (swatch, hex, opacity) that opens the "Choose color" panel, the same
 * titled solid picker the text shadow uses.
 */
export default function SolidColorPickerField({
  color,
  opacity,
  solidRow,
  onChange,
}: {
  color: string;
  opacity: number;
  solidRow?: boolean;
  onChange: (patch: { color?: string; opacity?: number }) => void;
}): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <ColorField
        ref={anchorRef}
        hex={color}
        opacity={opacity}
        active={isOpen}
        solidRow={solidRow}
        onOpen={() => setIsOpen(true)}
      />
      <TextColorPickerPanel
        isOpen={isOpen}
        triggerRef={anchorRef}
        onClose={() => setIsOpen(false)}
        title='Choose color'
        color={{ hex: color, alpha: opacity }}
        colorMode='solid'
        gradient={UNUSED_GRADIENT}
        mixed={false}
        onSelectSolid={(next) => onChange({ color: next.hex, opacity: next.alpha ?? opacity })}
        onModeChange={noop}
        onGradientChange={noop}
      />
    </>
  );
}
