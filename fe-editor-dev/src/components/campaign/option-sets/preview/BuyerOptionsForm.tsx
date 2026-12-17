'use client';

import classNames from 'classnames';
import { type ReactNode, useMemo } from 'react';
import type {
  OptionPreviewValue,
  OptionPreviewValues,
} from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import OptionPreviewList from './OptionPreviewList';
import type { PreviewBuyer } from './types';
import { useVisibleOptions } from './useVisibleOptions';

interface BuyerOptionsFormProps {
  header: ReactNode;
  options: CampaignOption[];
  values: OptionPreviewValues;
  onValueChange: (id: string, patch: Partial<OptionPreviewValue>) => void;
  buyer?: PreviewBuyer;
  isInPage?: (option: CampaignOption) => boolean;
  className?: string;
}

export default function BuyerOptionsForm({
  header,
  options,
  values,
  onValueChange,
  buyer,
  isInPage,
  className,
}: BuyerOptionsFormProps) {
  const evaluatedOptions = useVisibleOptions(options, values);
  const visibleOptions = useMemo(
    () => (isInPage ? evaluatedOptions.filter(isInPage) : evaluatedOptions),
    [evaluatedOptions, isInPage],
  );

  return (
    <div className={classNames('flex flex-col', className ?? 'gap-2')}>
      {header}
      <OptionPreviewList
        options={visibleOptions}
        values={values}
        onValueChange={onValueChange}
        buyer={buyer}
      />
    </div>
  );
}
