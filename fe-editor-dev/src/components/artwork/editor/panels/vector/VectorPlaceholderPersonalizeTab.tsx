'use client';

import type React from 'react';
import { useCallback } from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import AdjustColorSection from '@/components/artwork/editor/panels/shared/personalize/AdjustColorSection';
import PersonalizeHeader from '@/components/artwork/editor/panels/shared/personalize/PersonalizeHeader';
import PersonalizeSection, {
  PersonalizeTabBody,
} from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import { usePersonalizeConfigUpdater } from '@/hooks/artwork/editor/usePersonalizeConfigUpdater';
import { useSelectedVectorLayer } from '@/hooks/artwork/editor/useSelectedVectorLayer';

export default function VectorPlaceholderPersonalizeTab(): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedVectorLayer();
  const updatePersonalize = usePersonalizeConfigUpdater({ selectedLayoutId, selectedLayer });
  const allowUpload = selectedLayer?.config?.allowUpload !== false;

  const handleAllowUploadChange = useCallback(
    (value: boolean) => updatePersonalize({ allowUpload: value }),
    [updatePersonalize],
  );

  return (
    <PersonalizeTabBody>
      <PersonalizeSection flushTop>
        <PersonalizeHeader
          title='Personalize upload'
          description='Set up how Buyers can customize their upload vector'
          isSelected={allowUpload}
          onChange={handleAllowUploadChange}
        />
      </PersonalizeSection>
      <SectionDivider />
      <AdjustColorSection selectedLayoutId={selectedLayoutId} selectedLayer={selectedLayer} />
    </PersonalizeTabBody>
  );
}
