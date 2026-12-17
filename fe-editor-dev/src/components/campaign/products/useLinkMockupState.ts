'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Key } from 'react-aria-components';
import { useShopifyProductVariants } from '@/hooks/campaign/products/useShopifyProductVariants';
import type {
  CampaignProduct,
  CampaignVariantMapping,
  ProductVariant,
  ProductVariantDimension,
  VariantMockupLinks,
} from '@/types/campaign.types';
import { updateSetMembership } from '@/utils/common.util';
import { resolveGroupedSelection } from '../shared/groupedSelection';

const FILTER_KEY_SEPARATOR = '::';
const EMPTY_DIMENSIONS: ProductVariantDimension[] = [];
const EMPTY_VARIANTS: ProductVariant[] = [];

export const filterKeyOf = (dimension: string, value: string) =>
  `${dimension}${FILTER_KEY_SEPARATOR}${value}`;

interface UseLinkMockupStateArgs {
  isOpen: boolean;
  products: CampaignProduct[];
  links: VariantMockupLinks;
  onLinksChange: (next: VariantMockupLinks) => void;
}

export function useLinkMockupState({
  isOpen,
  products,
  links,
  onLinksChange,
}: UseLinkMockupStateArgs) {
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string | null>>({});
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const legacyResourceIds = useMemo(
    () => products.map((product) => product.legacyResourceId),
    [products],
  );
  const { variantsByProductId, isLoading, isError, refetch } = useShopifyProductVariants(
    legacyResourceIds,
    isOpen,
  );

  useEffect(() => {
    if (!isOpen) return;
    setSearchInput('');
    setSearch('');
    setGroupBy(null);
    setFilters({});
    setExpandedGroups(new Set());
    setSelectedIds(new Set());
    setActiveProductId(products[0]?.id ?? null);
  }, [isOpen, products]);

  const activeProduct = products.find((product) => product.id === activeProductId) ?? products[0];
  const productData = activeProduct ? variantsByProductId[activeProduct.id] : undefined;
  const dimensions = productData?.dimensions ?? EMPTY_DIMENSIONS;
  const variants = productData?.variants ?? EMPTY_VARIANTS;
  const activeGroupBy =
    groupBy && dimensions.some((dimension) => dimension.name === groupBy)
      ? groupBy
      : (dimensions[0]?.name ?? null);

  const filteredVariants = useMemo(() => {
    const query = search.trim().toLowerCase();
    return variants.filter(
      (variant) =>
        dimensions.every((dimension) => {
          const selected = filters[dimension.name];
          return !selected || variant.options[dimension.name] === selected;
        }) &&
        (!query ||
          Object.values(variant.options).some((value) => value.toLowerCase().includes(query)) ||
          variant.sku.toLowerCase().includes(query)),
    );
  }, [dimensions, filters, search, variants]);

  const groups = useMemo(() => {
    const map = new Map<string, ProductVariant[]>();
    for (const variant of filteredVariants) {
      const key = (activeGroupBy && variant.options[activeGroupBy]) || variant.sku || variant.id;
      const list = map.get(key);
      if (list) list.push(variant);
      else map.set(key, [variant]);
    }
    return [...map.entries()];
  }, [activeGroupBy, filteredVariants]);

  const variantLabel = (variant: ProductVariant) => {
    const rest = dimensions
      .filter((dimension) => dimension.name !== activeGroupBy)
      .map((dimension) => variant.options[dimension.name])
      .filter(Boolean)
      .join(' / ');
    return rest || (activeGroupBy ? variant.options[activeGroupBy] : undefined) || variant.sku;
  };

  const variantProductIndex = useMemo(
    () =>
      Object.fromEntries(
        Object.values(variantsByProductId).flatMap((data) =>
          data.variants.map((variant) => [variant.id, data.productId]),
        ),
      ) as Record<string, string>,
    [variantsByProductId],
  );

  const mappings = useMemo<CampaignVariantMapping[]>(
    () =>
      products.flatMap((product) =>
        (variantsByProductId[product.id]?.variants ?? []).flatMap((variant) => {
          const mockupId = links[variant.id];
          return mockupId ? [{ productGid: product.id, variantGid: variant.id, mockupId }] : [];
        }),
      ),
    [links, products, variantsByProductId],
  );

  const selectedCount = selectedIds.size;
  const allSelected =
    filteredVariants.length > 0 && filteredVariants.every((variant) => selectedIds.has(variant.id));
  const anySelectedLinked = [...selectedIds].some((id) => links[id]);
  const anyLinked = mappings.length > 0;

  const setVariantSelection = (ids: string[], isSelected: boolean) => {
    setSelectedIds((prev) => updateSetMembership(prev, ids, isSelected));
  };

  const visibleIds = () => filteredVariants.map((variant) => variant.id);
  const selectAll = () => setVariantSelection(visibleIds(), true);
  const deselectAll = () => setSelectedIds(new Set());
  const toggleAll = () => setVariantSelection(visibleIds(), !allSelected);

  const linkVariants = (ids: string[], mockupId: string) => {
    const next = { ...links };
    for (const id of ids) next[id] = mockupId;
    onLinksChange(next);
  };

  const unlinkVariants = (ids: string[]) => {
    const next = { ...links };
    for (const id of ids) delete next[id];
    onLinksChange(next);
  };

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectProduct = (productId: string) => {
    setActiveProductId(productId);
    setSelectedIds(new Set());
  };

  const handleSearchInputChange = (value: string) => {
    setSearchInput(value);
    if (value.trim() === '') setSearch('');
  };
  const submitSearch = () => setSearch(searchInput.trim());

  const activeFilters = dimensions.flatMap((dimension) => {
    const value = filters[dimension.name];
    return value ? [{ dimension: dimension.name, value }] : [];
  });
  const filterLabel = activeFilters.length
    ? activeFilters.map((entry) => entry.value).join(', ')
    : null;
  const filterValue = activeFilters.map((entry) => filterKeyOf(entry.dimension, entry.value));

  const handleFilterChange = (keys: readonly Key[]) => {
    const next: Record<string, string | null> = {};
    for (const dimension of dimensions) {
      const dimensionKeys = dimension.values.map((value) => filterKeyOf(dimension.name, value));
      const picked = resolveGroupedSelection(keys, filterValue, dimensionKeys);
      next[dimension.name] = picked
        ? picked.slice(dimension.name.length + FILTER_KEY_SEPARATOR.length)
        : null;
    }
    setFilters(next);
  };

  return {
    activeProduct,
    selectProduct,
    isLoading,
    isError,
    refetch,
    hasVariants: variants.length > 0,
    dimensions,
    searchInput,
    handleSearchInputChange,
    submitSearch,
    groupBy: activeGroupBy,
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
  };
}
