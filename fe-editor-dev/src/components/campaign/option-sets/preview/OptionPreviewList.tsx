'use client';

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { MouseEvent as ReactMouseEvent } from 'react';
import type {
  OptionPreviewValue,
  OptionPreviewValues,
} from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { getPreviewValue } from '@makeit-pod/core/personalization/resolve';
import OptionPreviewItem from './OptionPreviewItem';
import type { PreviewBuyer, PreviewSetup } from './types';

const INTERACTIVE_SELECTOR = 'input, textarea, button, label, [role="button"], [role="option"]';

class PreviewMouseSensor extends MouseSensor {
  static activators = [
    {
      eventName: 'onMouseDown' as const,
      handler: ({ nativeEvent }: ReactMouseEvent) =>
        nativeEvent.button === 0 && !(nativeEvent.target as Element).closest(INTERACTIVE_SELECTOR),
    },
  ];
}

interface OptionPreviewListProps {
  options: CampaignOption[];
  values: OptionPreviewValues;
  onValueChange: (id: string, patch: Partial<OptionPreviewValue>) => void;
  setup?: PreviewSetup;
  buyer?: PreviewBuyer;
}

export default function OptionPreviewList({
  options,
  values,
  onValueChange,
  setup,
  buyer,
}: OptionPreviewListProps) {
  const sensors = useSensors(
    useSensor(PreviewMouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!setup || !over || active.id === over.id) return;
    const from = options.findIndex((option) => option.id === active.id);
    const to = options.findIndex((option) => option.id === over.id);
    if (from < 0 || to < 0) return;
    setup.onReorder(from, to);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext
        items={options.map((option) => option.id)}
        strategy={verticalListSortingStrategy}
      >
        {options.map((option) => (
          <OptionPreviewItem
            key={option.id}
            option={option}
            value={getPreviewValue(option, values)}
            onChange={(patch) => onValueChange(option.id, patch)}
            setup={
              setup && {
                isSelected: setup.selectedIds.has(option.id),
                isHovered: setup.hoveredId === option.id,
                onHoverChange: (isHovered) => setup.onHoverChange(isHovered ? option.id : null),
                onEdit: () => setup.onEdit(option.id),
                onCopy: () => setup.onCopy(option.id),
                onRemove: () => setup.onRemove(option.id),
              }
            }
            buyer={buyer && { onEdit: () => buyer.onEdit(option.id) }}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
}
