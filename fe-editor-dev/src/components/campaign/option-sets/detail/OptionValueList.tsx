'use client';

import { DndContext } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Button as RACButton } from 'react-aria-components';
import ChangeThumbnailModal, {
  type ThumbnailValue,
} from '@/components/library/ChangeThumbnailModal';
import { OPTION_VALUE_COLLAPSED_COUNT } from '@/constants/campaign.constants';
import { useDeleteModal } from '@/hooks/useModal.hook';
import { useSortableReorderList } from '@/hooks/useSortableReorderList';
import type { OptionValue } from '@makeit-pod/core/personalization/options/types';
import { isSourceOptionValue } from '@/lib/campaign/campaignOptionSets';
import OptionValueRow from './OptionValueRow';

const quoted = (labels: string[]) => labels.map((label) => `"${label}"`).join(', ');

interface OptionValueListProps {
  values: OptionValue[];
  showThumbnail: boolean;
  canEditValues: boolean;
  conditionUsersOf: (valueId: string) => string[];
  onValueChange: (valueId: string, patch: Partial<OptionValue>) => void;
  onReorder: (from: number, to: number) => void;
  onRemove: (valueId: string) => void;
  onChangeThumbnail: (valueId: string, value: ThumbnailValue) => Promise<boolean>;
}

export default function OptionValueList({
  values,
  showThumbnail,
  canEditValues,
  conditionUsersOf,
  onValueChange,
  onReorder,
  onRemove,
  onChangeThumbnail,
}: OptionValueListProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [thumbnailValueId, setThumbnailValueId] = useState<string | null>(null);
  const [isSavingThumbnail, setIsSavingThumbnail] = useState(false);
  const { handleOpen: openDeleteModal, handleClose: closeDeleteModal } = useDeleteModal();

  const isCollapsible = values.length > OPTION_VALUE_COLLAPSED_COUNT;
  const visibleValues =
    isCollapsible && !isExpanded ? values.slice(0, OPTION_VALUE_COLLAPSED_COUNT) : values;

  const visibleIds = visibleValues.map((value) => value.id);
  const { dndContextProps } = useSortableReorderList(visibleIds, onReorder);
  const thumbnailValue = values.find((value) => value.id === thumbnailValueId) ?? null;

  const requestDelete = (value: OptionValue, index: number) => {
    const users = conditionUsersOf(value.id);
    if (users.length === 0) {
      onRemove(value.id);
      return;
    }
    const label = value.label.trim() || `Value ${index + 1}`;
    openDeleteModal({
      title: 'Delete this value?',
      content: `"${label}" is used in the conditions of ${quoted(users)}. Deleting it will also remove it from those conditions.`,
      handleDelete: () => {
        onRemove(value.id);
        closeDeleteModal();
      },
    });
  };

  const saveThumbnail = async (value: ThumbnailValue) => {
    if (!thumbnailValueId) return;
    setIsSavingThumbnail(true);
    try {
      if (await onChangeThumbnail(thumbnailValueId, value)) setThumbnailValueId(null);
    } finally {
      setIsSavingThumbnail(false);
    }
  };

  return (
    <div className='flex w-full flex-col items-center gap-5 rounded-2xl bg-(--background-neutral-light) p-4'>
      <DndContext {...dndContextProps}>
        <SortableContext items={visibleIds} strategy={verticalListSortingStrategy}>
          <div className='flex w-full flex-col gap-4'>
            {visibleValues.map((value, index) => (
              <OptionValueRow
                key={value.id}
                value={value}
                showThumbnail={showThumbnail}
                canDelete={canEditValues && !isSourceOptionValue(value)}
                isDeleteDisabled={values.length <= 1}
                onLabelChange={(label) => onValueChange(value.id, { label })}
                onToggleHidden={() => onValueChange(value.id, { hidden: !value.hidden })}
                onChangeThumbnail={() => setThumbnailValueId(value.id)}
                onDelete={() => requestDelete(value, index)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {isCollapsible && (
        <RACButton
          className='flex cursor-pointer items-center gap-2 text-(--content-neutral-medium) t12-medium'
          onPress={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded ? 'Hide less' : 'Show all'}
          {isExpanded ? (
            <ChevronUp size={16} aria-hidden='true' />
          ) : (
            <ChevronDown size={16} aria-hidden='true' />
          )}
        </RACButton>
      )}
      {showThumbnail && (
        <ChangeThumbnailModal
          isOpen={thumbnailValue !== null}
          onClose={() => setThumbnailValueId(null)}
          name={thumbnailValue?.label.trim() || 'Value'}
          imageUrl={thumbnailValue?.thumbnail}
          isSaving={isSavingThumbnail}
          onSave={(value) => void saveThumbnail(value)}
        />
      )}
    </div>
  );
}
