'use client';

import classNames from 'classnames';
import { type ReactNode, useMemo } from 'react';
import type {
  OptionPreviewValue,
  OptionPreviewValues,
} from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { ArtworkLayout, DesignElement } from '@/types/campaign.types';
import ArtworkPreview, { type PreviewLayer } from './ArtworkPreview';
import OptionPreviewList from './OptionPreviewList';
import PreviewEmptyState from './PreviewEmptyState';
import type { PreviewSetup } from './types';
import { useVisibleOptions } from './useVisibleOptions';

const NO_ELEMENTS: DesignElement[] = [];
const NO_LAYOUTS: ArtworkLayout[] = [];

const resolveLayer = (
  option: CampaignOption | undefined,
  elements: DesignElement[],
  layouts: ArtworkLayout[],
): PreviewLayer | null => {
  const element = elements.find((item) => item.id === option?.sourceElementId);
  if (!element?.bounds) return null;
  const layoutIds = new Set(element.layoutIds);
  return {
    name: element.name,
    bounds: element.bounds,
    layouts: layouts.filter((layout) => layoutIds.has(layout.id)),
  };
};

interface OptionPreviewLayoutProps {
  artworkImage: string;
  highlightImage?: string;
  isReadOnly?: boolean;
  elements?: DesignElement[];
  layouts?: ArtworkLayout[];
  options: CampaignOption[];
  values: OptionPreviewValues;
  onValueChange: (id: string, patch: Partial<OptionPreviewValue>) => void;
  setup?: PreviewSetup;
  isInPage?: (option: CampaignOption) => boolean;
  pageTabs?: ReactNode;
  className?: string;
}

export default function OptionPreviewLayout({
  artworkImage,
  highlightImage = '',
  isReadOnly = false,
  elements = NO_ELEMENTS,
  layouts = NO_LAYOUTS,
  options,
  values,
  onValueChange,
  setup,
  isInPage,
  pageTabs,
  className,
}: OptionPreviewLayoutProps) {
  const evaluatedOptions = useVisibleOptions(options, values);
  const visibleOptions = useMemo(
    () => (isInPage ? evaluatedOptions.filter(isInPage) : evaluatedOptions),
    [evaluatedOptions, isInPage],
  );
  const hasPageOptions = useMemo(
    () => (isInPage ? options.some(isInPage) : options.length > 0),
    [options, isInPage],
  );

  const layer = useMemo(
    () =>
      resolveLayer(
        options.find((option) => option.id === setup?.hoveredId && (!isInPage || isInPage(option))),
        elements,
        layouts,
      ),
    [options, setup?.hoveredId, elements, layouts, isInPage],
  );

  const handleReorder = (from: number, to: number) => {
    const fromIndex = options.indexOf(visibleOptions[from]);
    const toIndex = options.indexOf(visibleOptions[to]);
    if (fromIndex < 0 || toIndex < 0) return;
    setup?.onReorder(fromIndex, toIndex);
  };

  const content = (
    <>
      <ArtworkPreview image={artworkImage} highlightImage={highlightImage} layer={layer} />
      {hasPageOptions ? (
        <div className='flex h-full min-w-0 flex-1 flex-col gap-2 overflow-y-auto pb-4'>
          <div inert={isReadOnly} className='flex flex-col gap-2'>
            <OptionPreviewList
              options={visibleOptions}
              values={values}
              onValueChange={onValueChange}
              setup={setup && { ...setup, onReorder: handleReorder }}
            />
          </div>
        </div>
      ) : (
        <PreviewEmptyState />
      )}
    </>
  );

  if (pageTabs) {
    return (
      <div
        className={classNames(
          'flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-neutral-light)',
          className,
        )}
      >
        {pageTabs}
        <div className='flex min-h-0 flex-1 items-start gap-4 bg-(--background-common-surface) p-4'>
          {content}
        </div>
      </div>
    );
  }

  return (
    <div
      className={classNames(
        'flex h-full min-w-0 flex-1 items-start gap-4 overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-inverse) p-4',
        className,
      )}
    >
      {content}
    </div>
  );
}
