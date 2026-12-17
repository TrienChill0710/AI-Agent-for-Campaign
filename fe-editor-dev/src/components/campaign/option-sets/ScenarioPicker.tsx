'use client';

import Button from '@/components/system/Button/Button';
import RadioGroup, { Radio } from '@/components/system/RadioGroup/RadioGroup';
import type {
  OptionPreviewValue,
  OptionPreviewValues,
} from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { OptionScenario } from '@/types/campaign.types';
import styles from '../Campaign.module.css';
import OptionPreviewLayout from './preview/OptionPreviewLayout';

interface ScenarioPickerProps {
  artworkImage: string;
  scenarios: OptionScenario[];
  options: CampaignOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUseScenario: () => void;
  onStartFromScratch: () => void;
  previewValues: OptionPreviewValues;
  onPreviewValueChange: (id: string, patch: Partial<OptionPreviewValue>) => void;
}

export default function ScenarioPicker({
  artworkImage,
  scenarios,
  options,
  selectedId,
  onSelect,
  onUseScenario,
  onStartFromScratch,
  previewValues,
  onPreviewValueChange,
}: ScenarioPickerProps) {
  return (
    <div className='flex min-h-0 flex-1 px-4 pb-4'>
      <div className='flex w-full justify-center gap-16'>
        <div className='flex w-50 shrink-0 flex-col gap-10 py-4'>
          <p className='text-(--content-neutral-medium) t16-semibold'>
            {scenarios.length > 0
              ? `Here are ${scenarios.length} ready-to-use scenarios for you`
              : 'No ready-to-use scenario for this campaign yet'}
          </p>
          <RadioGroup
            aria-label='Ready-to-use scenarios'
            value={selectedId ?? ''}
            onChange={onSelect}
            className={styles.scenarioRadioGroup}
          >
            {scenarios.map((scenario) => (
              <Radio key={scenario.id} value={scenario.id} className={styles.scenarioRadio}>
                {scenario.label}
              </Radio>
            ))}
          </RadioGroup>
          <div className='flex w-full flex-col gap-4'>
            <Button
              variant='fill'
              color='neutral'
              size='medium'
              wrapperClassName='w-full'
              className='w-full'
              onPress={onUseScenario}
              isDisabled={!selectedId}
            >
              Use this scenario
            </Button>
            <Button
              variant='outline'
              color='neutral'
              size='medium'
              wrapperClassName='w-full'
              className='w-full'
              onPress={onStartFromScratch}
            >
              Start from scratch
            </Button>
          </div>
        </div>
        <OptionPreviewLayout
          className='max-w-4xl'
          isReadOnly
          artworkImage={artworkImage}
          options={options}
          values={previewValues}
          onValueChange={onPreviewValueChange}
        />
      </div>
    </div>
  );
}
