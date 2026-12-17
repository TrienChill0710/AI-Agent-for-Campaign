import type React from 'react';
import TypographyControls from '../TypographyControls';
import TextBoxOptions from '../TextBoxOptions';
import {
  withScaleTextMaxSize,
  withScaleTextMinSize,
} from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import { MIN_PLAIN_TEXT_FONT_SIZE } from '@makeit-pod/core/artwork/engines/text/types';
import type { StyleDraft } from './types';

export default function DraftTypography({
  draft,
  onChange,
}: {
  draft: StyleDraft;
  onChange: (patch: Partial<StyleDraft>) => void;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-2 border-t border-(--border-neutral-light) pt-4'>
      <TypographyControls
        className='flex flex-col gap-2'
        sizeDisabled={draft.layoutMode === 'scale-text'}
        sizeMin={MIN_PLAIN_TEXT_FONT_SIZE}
        family={draft.family}
        weight={draft.weight}
        size={draft.size}
        lineHeight={draft.lineHeight}
        letterSpacing={draft.letterSpacing}
        onFamilyChange={(patch) => onChange(patch)}
        onWeightChange={(weight) => onChange({ weight })}
        onSizeChange={(size) => onChange({ size })}
        onLineHeightChange={(lineHeight) => onChange({ lineHeight })}
        onLetterSpacingChange={(letterSpacing) => onChange({ letterSpacing })}
      />

      <TextBoxOptions
        scaleText={draft.layoutMode === 'scale-text'}
        minSize={draft.minSize}
        maxSize={draft.maxSize}
        onScaleTextChange={(enabled) =>
          onChange({ layoutMode: enabled ? 'scale-text' : 'fit-width-box' })
        }
        onMinSizeChange={(minSize) => onChange(withScaleTextMinSize(draft, minSize))}
        onMaxSizeChange={(maxSize) => onChange(withScaleTextMaxSize(draft, maxSize))}
      />
    </div>
  );
}
