'use client';

import type React from 'react';
import { memo, useCallback } from 'react';
import Divider from '@/components/common/Divider';
import PersonalizeSection, {
  PersonalizeTabBody,
} from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import PersonalizeCollectionCard from '@/components/artwork/editor/panels/shared/personalize/PersonalizeCollectionCard';
import PersonalizeToggleRow from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleRow';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';
import { useLayerConfigIdList } from '@/hooks/artwork/editor/useLayerConfigIdList';
import { useLayerConfigUpdater } from '@/hooks/artwork/editor/useLayerConfigUpdater';
import { useSelectedArtworkTextLayer } from '@/hooks/artwork/editor/useSelectedArtworkTextLayer';
import PersonalizeChoiceCard from './PersonalizeChoiceCard';
import { type PersonalizeTextOption, usePersonalizeTextChoices } from './usePersonalizeTextChoices';

const OPTIONS: Array<{
  option: PersonalizeTextOption;
  title: string;
  choicesLabel: string;
  enabledKey: string;
  choicesKey: string;
  disabledHint: string;
}> = [
  {
    option: 'font',
    title: 'Font',
    choicesLabel: "Buyer's font choices",
    enabledKey: 'personalizeFontFamily',
    choicesKey: 'personalizeFontCollections',
    disabledHint: 'Select a font from Libraries to enable this option.',
  },
  {
    option: 'color',
    title: 'Text color',
    choicesLabel: "Buyer's color choices",
    enabledKey: 'personalizeTextColor',
    choicesKey: 'personalizeTextColorCollections',
    disabledHint: 'Select a color from Libraries to enable this option.',
  },
  {
    option: 'pattern',
    title: 'Text pattern',
    choicesLabel: "Buyer's pattern choices",
    enabledKey: 'personalizeTextPattern',
    choicesKey: 'personalizeTextPatternCollections',
    disabledHint: 'Select a pattern from Libraries to enable this option.',
  },
];

type SelectedTextLayer = NonNullable<
  ReturnType<typeof useSelectedArtworkTextLayer>['selectedTextLayer']
>;

/** Whether the buyer may type their own text: core saves it as the `textContent` setting. */
const TEXT_CONTENT_KEY = 'personalizeTextContent';

function PersonalizeContentSection({
  selectedLayoutId,
  selectedLayer,
}: {
  selectedLayoutId: string | null;
  selectedLayer: SelectedTextLayer | null;
}): React.ReactElement {
  const updateConfig = useLayerConfigUpdater({ selectedLayoutId, selectedLayer });
  const handleChange = useCallback(
    (value: boolean) => updateConfig({ [TEXT_CONTENT_KEY]: value }),
    [updateConfig],
  );

  return (
    <PersonalizeSection flushTop>
      <PersonalizeToggleRow
        label='Text content'
        isSelected={selectedLayer?.config?.[TEXT_CONTENT_KEY] === true}
        onChange={handleChange}
        size='md'
      />
    </PersonalizeSection>
  );
}

function PersonalizeOptionSection({
  spec,
  selectedLayoutId,
  selectedLayer,
}: {
  spec: (typeof OPTIONS)[number];
  selectedLayoutId: string | null;
  selectedLayer: SelectedTextLayer | null;
}): React.ReactElement {
  const { hasSource, isLoading, choices } = usePersonalizeTextChoices(spec.option);
  const { ids, toggle, updateConfig } = useLayerConfigIdList({
    selectedLayoutId,
    selectedLayer,
    key: spec.choicesKey,
  });
  const isEnabled = hasSource && selectedLayer?.config?.[spec.enabledKey] === true;

  const handleEnabledChange = useCallback(
    (value: boolean) => updateConfig({ [spec.enabledKey]: value }),
    [spec.enabledKey, updateConfig],
  );

  return (
    <PersonalizeSection className='gap-6'>
      <PersonalizeToggleRow
        label={spec.title}
        isSelected={isEnabled}
        onChange={handleEnabledChange}
        isDisabled={!hasSource}
        disabledHint={hasSource ? undefined : spec.disabledHint}
        size='md'
        hintWidth={320}
      />
      {isEnabled ? (
        <div className='flex flex-col gap-3'>
          <span className='t12-medium text-(--content-neutral-strong)'>{spec.choicesLabel}</span>
          {isLoading ? (
            <SkeletonBlock className='h-16 rounded-xl' />
          ) : (
            choices.map((choice) =>
              spec.option === 'font' ? (
                <PersonalizeChoiceCard
                  key={choice.id}
                  choice={choice}
                  isSelected={ids.has(choice.id)}
                  onToggle={() => toggle(choice.id)}
                />
              ) : (
                <PersonalizeCollectionCard
                  key={choice.id}
                  name={choice.name}
                  thumbnail={choice.thumbnail}
                  isSelected={ids.has(choice.id)}
                  onToggle={() => toggle(choice.id)}
                  assetType={spec.option}
                  libraryId={choice.collection.libraryId}
                  collectionId={choice.id}
                />
              ),
            )
          )}
        </div>
      ) : null}
    </PersonalizeSection>
  );
}

function PersonalizeTab(): React.ReactElement {
  const { selectedLayoutId, selectedTextLayer } = useSelectedArtworkTextLayer();

  return (
    <PersonalizeTabBody>
      <PersonalizeContentSection
        selectedLayoutId={selectedLayoutId}
        selectedLayer={selectedTextLayer}
      />
      {OPTIONS.map((spec) => (
        <div key={spec.option}>
          <Divider />
          <PersonalizeOptionSection
            spec={spec}
            selectedLayoutId={selectedLayoutId}
            selectedLayer={selectedTextLayer}
          />
        </div>
      ))}
    </PersonalizeTabBody>
  );
}

// The panel above re-renders on every layer edit; the tab follows its own subscriptions.
export default memo(PersonalizeTab);
