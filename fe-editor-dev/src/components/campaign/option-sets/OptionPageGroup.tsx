'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import { useCollapseScrollFollow } from '@/hooks/useCollapseScrollFollow';
import OptionGroupBody from './OptionGroupBody';
import PageGroupHeader from './PageGroupHeader';
import type { OptionGroupActions, OptionPageView } from './types';

interface OptionPageGroupProps {
  page: OptionPageView;
  options: CampaignOption[];
  allOptions: CampaignOption[];
  selectedIds: ReadonlySet<string>;
  query: string;
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
  actions: OptionGroupActions;
}

export default function OptionPageGroup({
  page,
  options,
  allOptions,
  selectedIds,
  query,
  isCollapsed,
  onToggleCollapsed,
  actions,
}: OptionPageGroupProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: page.id });
  const isExpanded = !isCollapsed || query !== '';
  const scrollFollowRef = useCollapseScrollFollow<HTMLElement>(isExpanded);

  return (
    <section
      ref={(node) => {
        setNodeRef(node);
        scrollFollowRef.current = node;
      }}
      aria-label={page.name}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      className='relative flex w-full shrink-0 flex-col bg-(--background-common-surface)'
    >
      <PageGroupHeader
        page={page}
        isExpanded={isExpanded}
        onToggle={onToggleCollapsed}
        reorder={{ setActivatorNodeRef, attributes, listeners, isDragging }}
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        <OptionGroupBody
          options={options}
          allOptions={allOptions}
          selectedIds={selectedIds}
          query={query}
          isPage
          actions={actions}
        />
      </CollapsibleSectionBody>
    </section>
  );
}
