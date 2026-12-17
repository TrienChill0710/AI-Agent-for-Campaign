'use client';

import { LayoutList, ListFilter } from 'lucide-react';
import { useEffect } from 'react';
import NoResult from '@/assets/images/common/no-result.svg';
import Button from '@/components/system/Button/Button';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import { DialogContent, DialogRoot } from '@/components/system/Dialog/Dialog';
import SearchField from '@/components/system/SearchField/SearchField';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import { toast } from '@/components/system/Toast/Toast';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';
import type {
  CampaignProduct,
  CampaignVariantMapping,
  SelectionItem,
  VariantMockupLinks,
} from '@/types/campaign.types';
import styles from '../Campaign.module.css';
import CampaignEmptyState from '../CampaignEmptyState';
import {
  filterSelectProps,
  filterSelectValueClass,
  tableHeaderCellClass,
  tableHeaderRowClass,
} from '../campaignStyles';
import CampaignModalHeader from '../shared/CampaignModalHeader';
import CampaignTableShell, { CampaignTableScroller } from '../shared/CampaignTableShell';
import CampaignTableSkeleton from '../shared/CampaignTableSkeleton';
import SelectionActionsMenu from '../shared/SelectionActionsMenu';
import MockupMenu from './MockupMenu';
import ProductTabs from './ProductTabs';
import VariantGroupRow from './VariantGroupRow';
import { filterKeyOf, useLinkMockupState } from './useLinkMockupState';

const LOAD_ERROR_LABEL = 'Failed to load variants. Please try again.';

interface LinkMockupModalProps {
  isOpen: boolean;
  products: CampaignProduct[];
  mockups: SelectionItem[];
  links: VariantMockupLinks;
  onLinksChange: (next: VariantMockupLinks) => void;
  onVariantsIndexed?: (index: Record<string, string>) => void;
  onClose: () => void;
  onBack: () => void;
  onSave: (mappings: CampaignVariantMapping[]) => void;
}

export default function LinkMockupModal({
  isOpen,
  products,
  mockups,
  links: currentLinks,
  onLinksChange,
  onVariantsIndexed,
  onClose,
  onBack,
  onSave,
}: LinkMockupModalProps) {
  const { confirmLeave } = useUnsavedChangesGuard(false);
  const {
    activeProduct,
    selectProduct,
    isLoading,
    isError,
    refetch,
    hasVariants,
    dimensions,
    searchInput,
    handleSearchInputChange,
    submitSearch,
    groupBy,
    setGroupBy,
    filterValue,
    filterLabel,
    handleFilterChange,
    groups,
    variantLabel,
    expandedGroups,
    toggleGroup,
    selectedIds,
    selectedCount,
    allSelected,
    anySelectedLinked,
    anyLinked,
    links,
    mappings,
    variantProductIndex,
    setVariantSelection,
    selectAll,
    deselectAll,
    toggleAll,
    linkVariants,
    unlinkVariants,
  } = useLinkMockupState({ isOpen, products, links: currentLinks, onLinksChange });

  useEffect(() => {
    onVariantsIndexed?.(variantProductIndex);
  }, [onVariantsIndexed, variantProductIndex]);

  const retry = () => void refetch();

  useEffect(() => {
    if (!isOpen || !isError) return;
    toast.danger(LOAD_ERROR_LABEL, undefined, { label: 'Retry', onClick: () => void refetch() });
  }, [isError, isOpen, refetch]);

  const handleClose = () => confirmLeave({ primaryAction: 'stay', onConfirm: onClose });

  const handleUnlinkAll = () => {
    unlinkVariants([...selectedIds]);
    toast.success('All mockup links removed.');
  };

  const isTableEmpty = !isLoading && (isError || !hasVariants || groups.length === 0);

  return (
    <DialogRoot
      isOpen={isOpen}
      onOpenChange={(open) => !open && handleClose()}
      isDismissable={false}
      modalClassName={styles.productModal}
    >
      <DialogContent className={styles.productDialog} aria-label='Link mockup'>
        <CampaignModalHeader
          title='Link mockup'
          onClose={handleClose}
          actions={
            <>
              <Button variant='outline' color='neutral' size='medium' onPress={onBack}>
                Back
              </Button>
              {anyLinked ? (
                <Button
                  variant='fill'
                  color='primary'
                  size='medium'
                  onPress={() => onSave(mappings)}
                >
                  Save
                </Button>
              ) : (
                <Button variant='fill' color='primary' size='medium' isDisabled>
                  Continue
                </Button>
              )}
            </>
          }
        />

        <div className='flex items-center justify-between gap-2 px-6 flex-col md:flex-row'>
          <div className='flex items-center gap-2 w-full flex-col md:flex-row'>
            <Select
              {...filterSelectProps}
              aria-label='Filter variants'
              placeholder='Filter'
              selectionMode='multiple'
              startContent={<ListFilter size={16} />}
              value={filterValue}
              onChange={handleFilterChange}
              renderValue={() => (
                <span className={filterSelectValueClass}>Filter: {filterLabel}</span>
              )}
            >
              {dimensions.map((dimension) => (
                <SelectSection key={dimension.name}>
                  {dimension.values.map((value) => (
                    <SelectItem key={value} id={filterKeyOf(dimension.name, value)}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectSection>
              ))}
            </Select>

            <SearchField
              placeholder='Search variants...'
              value={searchInput}
              onChange={handleSearchInputChange}
              onSubmit={submitSearch}
              className='h-9! w-full! md:w-82!'
            />
          </div>

          <Select
            {...filterSelectProps}
            aria-label='Group by'
            placeholder='Group by'
            startContent={<LayoutList size={16} />}
            value={groupBy}
            onChange={(key) => {
              if (key) setGroupBy(String(key));
            }}
            renderValue={() => (
              <span className={filterSelectValueClass}>Group by: {groupBy ?? ''}</span>
            )}
          >
            {dimensions.map((dimension) => (
              <SelectItem key={dimension.name} id={dimension.name}>
                {dimension.name}
              </SelectItem>
            ))}
          </Select>
        </div>

        <CampaignTableShell>
          {(isLoading || groups.length > 0) && (
            <div className={tableHeaderRowClass}>
              {selectedCount > 0 && !isLoading ? (
                <>
                  <div className='flex w-100 min-w-0 shrink-0 items-center gap-3'>
                    <Checkbox
                      aria-label='Select all variants'
                      isSelected={allSelected}
                      isIndeterminate={!allSelected}
                      onChange={toggleAll}
                    />
                    <span className={tableHeaderCellClass}>{selectedCount} selected</span>
                    <SelectionActionsMenu onSelectAll={selectAll} onDeselectAll={deselectAll} />
                  </div>
                  <div className='flex items-center justify-end gap-3'>
                    {anySelectedLinked && (
                      <Button
                        variant='outline'
                        color='neutral'
                        size='small'
                        className={styles.variantHeaderButton}
                        onPress={handleUnlinkAll}
                      >
                        Unlink all mockup
                      </Button>
                    )}
                    <MockupMenu
                      mockups={mockups}
                      onPick={(mockupId) => linkVariants([...selectedIds], mockupId)}
                      trigger={
                        <Button
                          variant='fill'
                          color='neutral'
                          size='small'
                          className={styles.variantHeaderButton}
                        >
                          Link mockup
                        </Button>
                      }
                    />
                  </div>
                </>
              ) : (
                <div className='flex w-100 min-w-0 shrink-0 items-center gap-3'>
                  <Checkbox
                    aria-label='Select all variants'
                    isSelected={false}
                    isDisabled={isLoading}
                    onChange={selectAll}
                  />
                  <span className={tableHeaderCellClass}>Variant</span>
                </div>
              )}
            </div>
          )}

          <CampaignTableScroller isEmpty={isTableEmpty}>
            {isLoading ? (
              <CampaignTableSkeleton variant='variants' label='Loading variants' />
            ) : isError ? (
              <CampaignEmptyState
                Icon={NoResult}
                label={LOAD_ERROR_LABEL}
                actionLabel='Retry'
                onAction={retry}
              />
            ) : !hasVariants ? (
              <CampaignEmptyState Icon={NoResult} label='No variants found' />
            ) : (
              groups.length === 0 && <CampaignEmptyState Icon={NoResult} label='No result found' />
            )}
            {!isLoading &&
              !isError &&
              groups.map(([groupName, groupVariants]) => {
                const groupKey = `${activeProduct?.id}:${groupBy}:${groupName}`;
                return (
                  <VariantGroupRow
                    key={groupKey}
                    groupName={groupName}
                    variants={groupVariants}
                    variantLabel={variantLabel}
                    mockups={mockups}
                    selectedIds={selectedIds}
                    links={links}
                    isExpanded={expandedGroups.has(groupKey)}
                    onToggleExpand={() => toggleGroup(groupKey)}
                    onSelect={setVariantSelection}
                    onLink={linkVariants}
                    onUnlink={unlinkVariants}
                  />
                );
              })}
          </CampaignTableScroller>

          {products.length > 0 && (
            <ProductTabs
              products={products}
              activeProductId={activeProduct?.id}
              onSelect={selectProduct}
            />
          )}
        </CampaignTableShell>
      </DialogContent>
    </DialogRoot>
  );
}
