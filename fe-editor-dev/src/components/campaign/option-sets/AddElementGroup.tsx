'use client';

import type { DesignElement } from '@/types/campaign.types';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import { useCollapseScrollFollow } from '@/hooks/useCollapseScrollFollow';
import { designElementRowKey } from '@/lib/campaign/campaignPageOrder';
import DesignElementRow from './DesignElementRow';
import PageGroupHeader from './PageGroupHeader';
import type { OptionPageView } from './types';

interface AddElementGroupProps {
  page: OptionPageView;
  elements: DesignElement[];
  isCollapsed: boolean;
  isExpandedBySearch: boolean;
  onToggleCollapsed: () => void;
  onAddElement: (element: DesignElement) => void;
}

export default function AddElementGroup({
  page,
  elements,
  isCollapsed,
  isExpandedBySearch,
  onToggleCollapsed,
  onAddElement,
}: AddElementGroupProps) {
  const isExpanded = !isCollapsed || isExpandedBySearch;
  const scrollFollowRef = useCollapseScrollFollow<HTMLElement>(isExpanded);

  if (elements.length === 0) return null;

  return (
    <section ref={scrollFollowRef} aria-label={page.name} className='flex w-full shrink-0 flex-col'>
      <PageGroupHeader page={page} isExpanded={isExpanded} onToggle={onToggleCollapsed} />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        <div className='flex flex-col gap-1 px-2 py-2'>
          {elements.map((element) => (
            <DesignElementRow
              key={designElementRowKey(element)}
              element={element}
              onAdd={() => onAddElement(element)}
            />
          ))}
        </div>
      </CollapsibleSectionBody>
    </section>
  );
}
