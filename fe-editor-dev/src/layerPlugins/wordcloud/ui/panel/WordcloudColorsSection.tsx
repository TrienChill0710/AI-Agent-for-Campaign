'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import BackgroundColorSection from '@/components/artwork/editor/panels/shared/BackgroundColorSection';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import type { WordcloudPaintPatch } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import type {
  WcColor,
  WordcloudConfig,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import SingleMixColorField from '../../../shared/ui/SingleMixColorField';

/** One colour setting: Single | Mix switch, then one colour or the colours it cycles. */
function ColorSettingSection({
  title,
  value,
  onChange,
}: {
  title: string;
  value: WcColor;
  onChange: (next: WcColor) => void;
}): React.ReactElement {
  return (
    <PanelSection title={title}>
      <div onPointerDown={stopCanvasPointerDown}>
        <SingleMixColorField
          label={`${title} mode`}
          value={value}
          onChange={(patch) => onChange({ ...value, ...patch })}
        />
      </div>
    </PanelSection>
  );
}

/**
 * Main word colour (Mix = one colour per letter, or per word with several main words), other
 * words colour (Mix = cycled per word) and background. Paint only: the saved layout is kept,
 * nothing is laid out again.
 */
export default function WordcloudColorsSection({
  config,
  onChange,
}: {
  config: WordcloudConfig;
  onChange: (patch: WordcloudPaintPatch) => void;
}): React.ReactElement {
  return (
    <>
      <ColorSettingSection
        title='Main word color'
        value={config.mainColor}
        onChange={(mainColor) => onChange({ mainColor })}
      />
      <ColorSettingSection
        title='Other words color'
        value={config.otherColor}
        onChange={(otherColor) => onChange({ otherColor })}
      />
      <BackgroundColorSection
        backgroundColor={config.backgroundColor}
        backgroundOpacity={config.backgroundOpacity}
        onChange={onChange}
      />
    </>
  );
}
