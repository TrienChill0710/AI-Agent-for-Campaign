'use client';

import { ChevronDown } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { ProductVariant, SelectionItem } from '@/types/campaign.types';
import styles from '../Campaign.module.css';
import MockupCell from './MockupCell';
import {
  variantChildMainClass,
  variantIconButtonClass,
  variantNameClass,
  variantRowMainClass,
  variantSubClass,
} from './variantStyles';

interface VariantGroupRowProps {
  groupName: string;
  variants: ProductVariant[];
  variantLabel: (variant: ProductVariant) => string;
  mockups: SelectionItem[];
  selectedIds: Set<string>;
  links: Record<string, string>;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSelect: (ids: string[], isSelected: boolean) => void;
  onLink: (ids: string[], mockupId: string) => void;
  onUnlink: (ids: string[]) => void;
}

export default function VariantGroupRow({
  groupName,
  variants,
  variantLabel,
  mockups,
  selectedIds,
  links,
  isExpanded,
  onToggleExpand,
  onSelect,
  onLink,
  onUnlink,
}: VariantGroupRowProps) {
  const childIds = variants.map((variant) => variant.id);
  const allChildrenSelected = childIds.every((id) => selectedIds.has(id));
  const someChildrenSelected = childIds.some((id) => selectedIds.has(id));
  const childMockupIds = [...new Set(childIds.map((id) => links[id]).filter(Boolean))] as string[];

  return (
    <div className='flex flex-col border-b border-(--border-neutral-light) bg-(--background-common-inverse)'>
      <div
        className={`group relative flex items-center gap-6 px-6 py-4 ${
          allChildrenSelected
            ? 'bg-(--background-neutral-light)'
            : 'bg-(--background-common-inverse)'
        }`}
      >
        <div className={variantRowMainClass}>
          <Checkbox
            aria-label={`Select ${groupName}`}
            isSelected={allChildrenSelected}
            isIndeterminate={someChildrenSelected && !allChildrenSelected}
            onChange={() => onSelect(childIds, !allChildrenSelected)}
          />
          <div className='flex min-w-0 flex-col gap-2'>
            <span className={variantNameClass}>{groupName}</span>
            <span className={variantSubClass}>{variants.length} variants</span>
          </div>
        </div>
        <MockupCell
          mockups={mockups}
          mockupIds={childMockupIds}
          onPick={(mockupId) => onLink(childIds, mockupId)}
          onRemove={() => onUnlink(childIds)}
        />
        <RACButton
          className={variantIconButtonClass}
          aria-label={isExpanded ? 'Collapse variants' : 'Expand variants'}
          onPress={onToggleExpand}
        >
          <ChevronDown
            size={20}
            aria-hidden='true'
            className={`${styles.variantChevron} ${isExpanded ? styles.variantChevronOpen : ''}`}
          />
        </RACButton>
      </div>

      <div className={`${styles.variantCollapse} ${isExpanded ? styles.variantCollapseOpen : ''}`}>
        <div className={styles.variantCollapseInner}>
          <div className='flex flex-col'>
            {variants.map((variant) => {
              const isSelected = selectedIds.has(variant.id);
              const linkedId = links[variant.id];
              const label = variantLabel(variant);
              return (
                <div
                  key={variant.id}
                  className={`${styles.variantChildRow} group relative flex items-center gap-6 py-4 pr-21 pl-14 ${
                    isSelected
                      ? 'bg-(--background-neutral-light)'
                      : 'bg-(--background-common-inverse)'
                  }`}
                >
                  <div className='pointer-events-none absolute top-0 right-8.25 left-8.25 border-t border-dashed border-(--border-neutral-light)' />
                  <div className={variantChildMainClass}>
                    <Checkbox
                      aria-label={`Select ${groupName} ${label}`}
                      isSelected={isSelected}
                      onChange={(checked) => onSelect([variant.id], checked)}
                    />
                    <div className='flex min-w-0 flex-col gap-2'>
                      <span className={variantNameClass}>{label}</span>
                      <span className={variantSubClass}>{variant.sku}</span>
                    </div>
                  </div>
                  <MockupCell
                    mockups={mockups}
                    mockupIds={linkedId ? [linkedId] : []}
                    onPick={(mockupId) => onLink([variant.id], mockupId)}
                    onRemove={() => onUnlink([variant.id])}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
