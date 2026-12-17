'use client';

import { ArrowUpAZ, CircleDashed, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Focusable } from 'react-aria-components';
import EmptyProducts from '@/assets/images/campaign/empty_mockup.svg';
import NoResult from '@/assets/images/common/no-result.svg';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import Badge from '@/components/system/Badge/Badge';
import Button from '@/components/system/Button/Button';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import { DialogContent, DialogRoot } from '@/components/system/Dialog/Dialog';
import SearchField from '@/components/system/SearchField/SearchField';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import { toast } from '@/components/system/Toast/Toast';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import { CAMPAIGN_MAX_PRODUCTS } from '@/constants/campaign.constants';
import { useShopifyProducts } from '@/hooks/campaign/products/useShopifyProducts';
import { useSubmittedSearch } from '@/hooks/campaign/useSubmittedSearch';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';
import type { ShopifyProductSort } from '@/lib/api/types.gen';
import { formatProductModified } from '@/lib/campaign/shopifyProducts';
import type { CampaignProduct, ProductStatus } from '@/types/campaign.types';
import { toggleSetItem, updateSetMembership } from '@/utils/common.util';
import styles from '../Campaign.module.css';
import CampaignEmptyState from '../CampaignEmptyState';
import {
  filterSelectProps,
  filterSelectValueClass,
  tableHeaderCellClass,
  tableHeaderRowClass,
  thumb48Class,
} from '../campaignStyles';
import CampaignModalHeader from '../shared/CampaignModalHeader';
import CampaignTableShell, { CampaignTableScroller } from '../shared/CampaignTableShell';
import CampaignTableSkeleton from '../shared/CampaignTableSkeleton';
import SelectionActionsMenu from '../shared/SelectionActionsMenu';

const SORT_LABELS: Record<ShopifyProductSort, string> = {
  title_asc: 'Alphabetical (A → Z)',
  title_desc: 'Alphabetical (Z → A)',
  updated_asc: 'Oldest first',
  updated_desc: 'Newest first',
};

const SORT_VALUE_LABELS: Record<ShopifyProductSort, string> = {
  title_asc: 'A-Z',
  title_desc: 'Z-A',
  updated_asc: 'Oldest',
  updated_desc: 'Newest',
};

const NAME_SORT_KEYS: ShopifyProductSort[] = ['title_asc', 'title_desc'];
const DATE_SORT_KEYS: ShopifyProductSort[] = ['updated_asc', 'updated_desc'];
const DEFAULT_SORT: ShopifyProductSort = 'title_asc';

const STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Active',
  draft: 'Draft',
};

const colMainClass = 'flex w-100 min-w-0 shrink-0 items-center gap-3';
const colFlexClass = 'min-w-0 flex-1';
const LOAD_ERROR_LABEL = 'Failed to load products. Please try again.';
const PRODUCT_LIMIT_MESSAGE = `You can select up to ${CAMPAIGN_MAX_PRODUCTS} products.`;
const EMPTY_TITLE = 'No products found';
const EMPTY_DESCRIPTION =
  "Your connected store doesn't have any products yet. Go to your Shopify admin to add products, then come back to continue.";

interface SelectProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContinue: (products: CampaignProduct[], droppedProductIds: string[]) => void;
  initialProducts: CampaignProduct[];
  resetKey?: number;
  campaignId: number | null;
}

export default function SelectProductsModal({
  isOpen,
  onClose,
  onContinue,
  initialProducts,
  resetKey = 0,
  campaignId,
}: SelectProductsModalProps) {
  const { confirmLeave } = useUnsavedChangesGuard(false);
  const search = useSubmittedSearch();
  const { reset: resetSearch } = search;
  const [status, setStatus] = useState<ProductStatus | null>(null);
  const [sort, setSort] = useState<ShopifyProductSort>(DEFAULT_SORT);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const droppedIdsRef = useRef<Set<string>>(new Set());
  const knownProductsRef = useRef(new Map<string, CampaignProduct>());
  const initialProductsRef = useRef(initialProducts);
  initialProductsRef.current = initialProducts;

  const {
    products,
    isLoading,
    isRefreshing,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useShopifyProducts({
    enabled: isOpen,
    search: search.submittedValue,
    status,
    sort,
    campaignId,
  });
  const showSkeleton = isLoading || isRefreshing;

  useEffect(() => {
    void resetKey;
    resetSearch();
    setStatus(null);
    setSort(DEFAULT_SORT);
    const initial = initialProductsRef.current;
    for (const product of initial)
      if (!knownProductsRef.current.has(product.id))
        knownProductsRef.current.set(product.id, product);
    setSelectedIds(new Set(initial.map((product) => product.id)));
    droppedIdsRef.current = new Set();
  }, [resetKey, resetSearch]);

  useEffect(() => {
    for (const product of products) knownProductsRef.current.set(product.id, product);
  }, [products]);

  const retry = () => void refetch();

  useEffect(() => {
    if (!isOpen || !isError) return;
    toast.danger(LOAD_ERROR_LABEL, undefined, { label: 'Retry', onClick: () => void refetch() });
  }, [isError, isOpen, refetch]);

  const hasQuery = search.submittedValue.length > 0 || status !== null;
  const isEmptyLibrary = !isLoading && !isError && products.length === 0 && !hasQuery;
  const isNoResult = !isLoading && !isError && products.length === 0 && hasQuery;

  const selectableProducts = products.filter(
    (product) => product.isSelectable || selectedIds.has(product.id),
  );
  const selectedCount = selectedIds.size;
  const isOverLimit = selectedCount > CAMPAIGN_MAX_PRODUCTS;
  const allVisibleSelected =
    selectableProducts.length > 0 &&
    selectableProducts.every((product) => selectedIds.has(product.id));

  const toggleProduct = (id: string) => {
    if (selectedIds.has(id)) {
      droppedIdsRef.current.add(id);
    } else if (selectedCount >= CAMPAIGN_MAX_PRODUCTS) {
      toast.warn(PRODUCT_LIMIT_MESSAGE);
      return;
    }
    setSelectedIds((prev) => toggleSetItem(prev, id));
  };

  const visibleIds = () => selectableProducts.map((product) => product.id);
  const selectAll = () => {
    const additions = visibleIds().filter((id) => !selectedIds.has(id));
    const allowed = additions.slice(0, Math.max(0, CAMPAIGN_MAX_PRODUCTS - selectedCount));
    if (allowed.length < additions.length) toast.warn(PRODUCT_LIMIT_MESSAGE);
    setSelectedIds((prev) => updateSetMembership(prev, allowed, true));
  };
  const deselectAll = () => {
    for (const id of visibleIds()) if (selectedIds.has(id)) droppedIdsRef.current.add(id);
    setSelectedIds((prev) => updateSetMembership(prev, visibleIds(), false));
  };

  const handleContinue = () => {
    const dropped = [...droppedIdsRef.current];
    droppedIdsRef.current = new Set();
    const selected = [...selectedIds].flatMap((id) => {
      const product = knownProductsRef.current.get(id);
      return product ? [product] : [];
    });
    onContinue(selected, dropped);
  };

  const handleClose = () => confirmLeave({ primaryAction: 'stay', onConfirm: onClose });

  return (
    <DialogRoot
      isOpen={isOpen}
      onOpenChange={(open) => !open && handleClose()}
      isDismissable={false}
      modalClassName={styles.productModal}
    >
      <DialogContent className={styles.productDialog} aria-label='Select product'>
        <CampaignModalHeader
          title='Select product'
          onClose={handleClose}
          actions={
            isOverLimit ? (
              <Tooltip content={PRODUCT_LIMIT_MESSAGE} offset={6}>
                <Focusable>
                  <span className='inline-flex'>
                    <Button
                      variant='fill'
                      color='primary'
                      size='medium'
                      isDisabled
                      className='pointer-events-none'
                    >
                      Continue
                    </Button>
                  </span>
                </Focusable>
              </Tooltip>
            ) : (
              <Button
                variant='fill'
                color='primary'
                size='medium'
                isDisabled={selectedCount === 0}
                onPress={handleContinue}
              >
                Continue
              </Button>
            )
          }
        />

        {!isEmptyLibrary && (
          <div className='flex items-center justify-between gap-2 px-6 flex-col md:flex-row'>
            <div className='flex items-center gap-2 flex-col md:flex-row w-full'>
              <Select
                {...filterSelectProps}
                aria-label='Status'
                placeholder='Status'
                startContent={<CircleDashed size={16} />}
                value={status}
                onChange={(key) => setStatus((key as ProductStatus) ?? null)}
                renderValue={() => (
                  <span className={filterSelectValueClass}>
                    {status ? `Status: ${STATUS_LABELS[status]}` : 'Status'}
                  </span>
                )}
              >
                {(Object.keys(STATUS_LABELS) as ProductStatus[]).map((option) => (
                  <SelectItem key={option} id={option}>
                    {STATUS_LABELS[option]}
                  </SelectItem>
                ))}
              </Select>

              <Select
                {...filterSelectProps}
                aria-label='Sort by'
                placeholder='Sort by'
                startContent={<ArrowUpAZ size={16} />}
                value={sort}
                onChange={(key) => setSort((key as ShopifyProductSort) ?? DEFAULT_SORT)}
                renderValue={() => (
                  <span className={filterSelectValueClass}>Sort by: {SORT_VALUE_LABELS[sort]}</span>
                )}
              >
                <SelectSection>
                  {NAME_SORT_KEYS.map((option) => (
                    <SelectItem key={option} id={option}>
                      {SORT_LABELS[option]}
                    </SelectItem>
                  ))}
                </SelectSection>
                <SelectSection>
                  {DATE_SORT_KEYS.map((option) => (
                    <SelectItem key={option} id={option}>
                      {SORT_LABELS[option]}
                    </SelectItem>
                  ))}
                </SelectSection>
              </Select>

              <SearchField
                placeholder='Search products...'
                value={search.inputValue}
                onChange={search.setInputValue}
                onSubmit={search.submit}
                className='h-9! w-full! md:w-82!'
              />
            </div>
          </div>
        )}

        <CampaignTableShell>
          {(showSkeleton || (!isError && products.length > 0)) && (
            <div className={tableHeaderRowClass}>
              <div className={colMainClass}>
                {selectedCount > 0 && !showSkeleton ? (
                  <>
                    <Checkbox
                      aria-label='Select all products'
                      isSelected={allVisibleSelected}
                      isIndeterminate={!allVisibleSelected}
                      onChange={() => (allVisibleSelected ? deselectAll() : selectAll())}
                    />
                    <span className={tableHeaderCellClass}>{selectedCount} selected</span>
                    <SelectionActionsMenu onSelectAll={selectAll} onDeselectAll={deselectAll} />
                  </>
                ) : (
                  <>
                    <Checkbox
                      aria-label='Select all products'
                      isSelected={false}
                      isDisabled={showSkeleton}
                      onChange={selectAll}
                    />
                    <span className={tableHeaderCellClass}>Product</span>
                  </>
                )}
              </div>
              <span className={`${tableHeaderCellClass} ${colFlexClass}`}>Last modified</span>
              <span className={`${tableHeaderCellClass} ${colFlexClass}`}>Status</span>
            </div>
          )}

          <CampaignTableScroller isEmpty={!showSkeleton && (isError || products.length === 0)}>
            {showSkeleton ? (
              <CampaignTableSkeleton label='Loading products' />
            ) : isError ? (
              <CampaignEmptyState
                Icon={NoResult}
                label={LOAD_ERROR_LABEL}
                actionLabel='Retry'
                onAction={retry}
              />
            ) : isEmptyLibrary ? (
              <CampaignEmptyState
                Icon={EmptyProducts}
                label={EMPTY_TITLE}
                description={EMPTY_DESCRIPTION}
              />
            ) : (
              isNoResult && <CampaignEmptyState Icon={NoResult} label='No result found' />
            )}
            {!showSkeleton &&
              !isError &&
              products.map((product) => {
                const isSelected = selectedIds.has(product.id);
                const isDisabled = !product.isSelectable && !isSelected;
                return (
                  <div
                    key={product.id}
                    className={`flex items-center gap-6 border-b border-(--border-neutral-light) px-6 py-4 ${
                      isDisabled
                        ? 'cursor-not-allowed bg-(--background-common-inverse) opacity-50'
                        : isSelected
                          ? 'cursor-pointer bg-(--background-primary-subtle)'
                          : 'cursor-pointer bg-(--background-common-inverse) hover:bg-(--background-neutral-light)'
                    }`}
                    aria-disabled={isDisabled || undefined}
                    onClick={isDisabled ? undefined : () => toggleProduct(product.id)}
                  >
                    <div className={colMainClass}>
                      <span onClick={(event) => event.stopPropagation()}>
                        <Checkbox
                          aria-label={`Select ${product.name}`}
                          isSelected={isSelected}
                          isDisabled={isDisabled}
                          onChange={() => toggleProduct(product.id)}
                        />
                      </span>
                      {product.thumbnail ? (
                        <Image
                          width={48}
                          height={48}
                          unoptimized
                          className={thumb48Class}
                          src={product.thumbnail}
                          alt=''
                        />
                      ) : (
                        <span
                          className={`${thumb48Class} flex items-center justify-center bg-(--background-neutral-light) text-(--content-neutral-medium)`}
                          aria-hidden='true'
                        >
                          <ImageIcon size={20} />
                        </span>
                      )}
                      <span className='min-w-0 flex-1 truncate t12-medium text-(--content-neutral-strong)'>
                        {product.name}
                      </span>
                    </div>
                    <span className={`t12-medium text-(--content-neutral-strong) ${colFlexClass}`}>
                      {formatProductModified(product.updatedAt)}
                    </span>
                    <div className={colFlexClass}>
                      <Badge state={product.status} />
                    </div>
                  </div>
                );
              })}
            {!showSkeleton && !isError && products.length > 0 && (
              <LoadMoreSentinel
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                fetchNextPage={fetchNextPage}
                className='h-px'
              />
            )}
          </CampaignTableScroller>
        </CampaignTableShell>
      </DialogContent>
    </DialogRoot>
  );
}
