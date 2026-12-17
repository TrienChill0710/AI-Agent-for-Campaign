import { useMemo } from 'react';
import type { OptionPreviewValues } from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { isOptionVisible } from '@makeit-pod/core/personalization/resolve';

export const useVisibleOptions = (options: CampaignOption[], values: OptionPreviewValues) =>
  useMemo(
    () => options.filter((option) => isOptionVisible(option, options, values)),
    [options, values],
  );
