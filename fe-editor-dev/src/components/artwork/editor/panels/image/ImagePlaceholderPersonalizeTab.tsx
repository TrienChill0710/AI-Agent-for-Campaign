'use client';

import type React from 'react';
import { useCallback, useMemo } from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import PersonalizeHeader from '@/components/artwork/editor/panels/shared/personalize/PersonalizeHeader';
import {
  PersonalizeCheckboxCard,
  PersonalizeRadioCard,
} from '@/components/artwork/editor/panels/shared/personalize/PersonalizeOptionCard';
import PersonalizeSection, {
  PersonalizeTabBody,
} from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import PersonalizeToggleRow from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleRow';
import RadioGroup from '@/components/system/RadioGroup/RadioGroup';
import {
  PERSONALIZE_PHOTO_EFFECTS,
  PERSONALIZE_PHOTO_TOOLS,
} from '@/constants/artworkPersonalize.constants';
import { useLayerConfigUpdater } from '@/hooks/artwork/editor/useLayerConfigUpdater';
import { usePersonalizeConfigUpdater } from '@/hooks/artwork/editor/usePersonalizeConfigUpdater';
import { useSelectedImageLayer } from '@/hooks/artwork/editor/useSelectedImageLayer';
import { readConfigStringList } from '@makeit-pod/core/personalization/library';

export default function ImagePlaceholderPersonalizeTab(): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedImageLayer();
  const updateConfig = useLayerConfigUpdater({ selectedLayoutId, selectedLayer });

  const config = selectedLayer?.config;
  const allowUpload = config?.allowUpload !== false;
  const applyEffects = allowUpload && config?.applyEffects === true;
  const applyTools = allowUpload && config?.applyTools === true;
  const effects = useMemo(() => readConfigStringList(config, 'photoEffects'), [config]);
  const tool = typeof config?.photoTool === 'string' ? config.photoTool : null;

  const updatePersonalize = usePersonalizeConfigUpdater({ selectedLayoutId, selectedLayer });
  const handleAllowUploadChange = useCallback(
    (value: boolean) => updatePersonalize({ allowUpload: value }),
    [updatePersonalize],
  );

  const handleApplyEffectsChange = useCallback(
    (value: boolean) => updatePersonalize({ applyEffects: value }),
    [updatePersonalize],
  );

  const handleEffectToggle = useCallback(
    (id: string, checked: boolean) =>
      updateConfig({
        photoEffects: checked
          ? [...effects.filter((effect) => effect !== id), id]
          : effects.filter((effect) => effect !== id),
      }),
    [effects, updateConfig],
  );

  const handleApplyToolsChange = useCallback(
    (value: boolean) =>
      updatePersonalize(
        value
          ? { applyTools: true, photoTool: tool ?? PERSONALIZE_PHOTO_TOOLS[0].id }
          : { applyTools: false },
      ),
    [tool, updatePersonalize],
  );

  const handleToolChange = useCallback(
    (value: string) => updateConfig({ photoTool: value }),
    [updateConfig],
  );

  return (
    <PersonalizeTabBody>
      <PersonalizeSection flushTop>
        <PersonalizeHeader
          title='Personalize upload'
          description='Set up how Buyers can customize their upload photo'
          isSelected={allowUpload}
          onChange={handleAllowUploadChange}
        />
      </PersonalizeSection>

      <SectionDivider />

      <PersonalizeSection className='gap-4'>
        <PersonalizeToggleRow
          label='Apply effects'
          isSelected={applyEffects}
          onChange={handleApplyEffectsChange}
          isDisabled={!allowUpload}
          disabledHint='Enable Upload photo first to use Photo effects'
        />
        {applyEffects ? (
          <div className='flex flex-col gap-3'>
            {PERSONALIZE_PHOTO_EFFECTS.map((option) => (
              <PersonalizeCheckboxCard
                key={option.id}
                label={option.label}
                thumbnail={option.thumbnail}
                isSelected={effects.includes(option.id)}
                onChange={(checked) => handleEffectToggle(option.id, checked)}
              />
            ))}
          </div>
        ) : null}
      </PersonalizeSection>

      <SectionDivider />

      <PersonalizeSection className='gap-4'>
        <PersonalizeToggleRow
          label='Apply tools'
          isSelected={applyTools}
          onChange={handleApplyToolsChange}
          isDisabled={!allowUpload}
          disabledHint='Enable Upload photo first to use Photo tools'
        />
        {applyTools ? (
          <RadioGroup aria-label='Photo tools' value={tool ?? ''} onChange={handleToolChange}>
            {PERSONALIZE_PHOTO_TOOLS.map((option) => (
              <PersonalizeRadioCard
                key={option.id}
                value={option.id}
                label={option.label}
                thumbnail={option.thumbnail}
              />
            ))}
          </RadioGroup>
        ) : null}
      </PersonalizeSection>
    </PersonalizeTabBody>
  );
}
