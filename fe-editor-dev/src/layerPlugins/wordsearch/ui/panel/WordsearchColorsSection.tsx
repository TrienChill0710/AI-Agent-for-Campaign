'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import BackgroundColorSection from '@/components/artwork/editor/panels/shared/BackgroundColorSection';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import type { WordsearchConfig } from '@makeit-pod/core/artwork/layers/wordsearch/engine/types';

const OPAQUE = 100;

type ColorsPatch = Partial<
  Pick<WordsearchConfig, 'backgroundColor' | 'backgroundOpacity' | 'textColor'>
>;

/** Background (shared: null colour = transparent) and letter colour, which is always opaque. */
export default function WordsearchColorsSection({
  backgroundColor,
  backgroundOpacity,
  textColor,
  onChange,
}: {
  backgroundColor: WordsearchConfig['backgroundColor'];
  backgroundOpacity: WordsearchConfig['backgroundOpacity'];
  textColor: string;
  onChange: (patch: ColorsPatch) => void;
}): React.ReactElement {
  return (
    <>
      <BackgroundColorSection
        backgroundColor={backgroundColor}
        backgroundOpacity={backgroundOpacity}
        onChange={onChange}
      />
      <PanelSection title='Text color'>
        <div onPointerDown={stopCanvasPointerDown}>
          <SolidColorPickerField
            color={textColor}
            opacity={OPAQUE}
            onChange={({ color }) => color && onChange({ textColor: color })}
          />
        </div>
      </PanelSection>
    </>
  );
}
