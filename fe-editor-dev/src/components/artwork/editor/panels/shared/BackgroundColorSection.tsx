'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import SolidColorPickerField from './SolidColorPickerField';
import { stopCanvasPointerDown } from './stopCanvasPointerDown';

const OPAQUE = 100;
const WHITE = '#FFFFFF';

export interface BackgroundColorPatch {
  backgroundColor?: string | null;
  backgroundOpacity?: number;
}

/**
 * A layer's own background: opacity 0 = transparent, stored as a null colour; 1-100 is kept
 * as `backgroundOpacity`. A new colour picked on a transparent background makes it solid.
 */
export default function BackgroundColorSection({
  backgroundColor,
  backgroundOpacity,
  onChange,
}: {
  backgroundColor: string | null;
  backgroundOpacity: number | undefined;
  onChange: (patch: BackgroundColorPatch) => void;
}): React.ReactElement {
  const shownColor = backgroundColor ?? WHITE;
  const shownOpacity = backgroundColor === null ? 0 : (backgroundOpacity ?? OPAQUE);

  return (
    <PanelSection title='Background color'>
      <div onPointerDown={stopCanvasPointerDown}>
        <SolidColorPickerField
          color={shownColor}
          opacity={shownOpacity}
          onChange={({ color, opacity }) => {
            const nextColor = color ?? shownColor;
            const nextOpacity = opacity ?? shownOpacity;
            if (nextOpacity === 0) {
              if (nextColor === shownColor) return onChange({ backgroundColor: null });
              return onChange({ backgroundColor: nextColor, backgroundOpacity: OPAQUE });
            }
            onChange({ backgroundColor: nextColor, backgroundOpacity: nextOpacity });
          }}
        />
      </div>
    </PanelSection>
  );
}
