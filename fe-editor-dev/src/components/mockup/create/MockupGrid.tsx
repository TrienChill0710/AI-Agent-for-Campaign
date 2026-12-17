'use client';

import Image from 'next/image';
import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ImageCard from '@/components/mockup/ImageCard';
import { MockupCategory } from '@/enums/mockup.enum';
import type { MockupFilterValues, TemplateImage } from '@/interfaces/mockup.interface';
import { matchesFilter } from '@/utils/common.util';
import { productImagesControllerFindAllOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { ProductImageResponseDto } from '@/lib/api/types.gen';
import MockupFilters from './MockupFilters';

// Map MockupCategory → API template filter value
const CATEGORY_TO_TEMPLATE: Partial<Record<MockupCategory, string>> = {
  [MockupCategory.MENS_CLOTHING]: 'mens_clothing',
  [MockupCategory.WOMENS_CLOTHING]: 'womens_clothing',
  [MockupCategory.KIDS_CLOTHING]: 'kids_clothing',
  [MockupCategory.ACCESSORIES]: 'accessories',
  [MockupCategory.HOME_LIVING]: 'home_and_living',
};

// Map API template → MockupCategory
const TEMPLATE_TO_CATEGORY: Record<string, MockupCategory> = {
  mens_clothing: MockupCategory.MENS_CLOTHING,
  womens_clothing: MockupCategory.WOMENS_CLOTHING,
  kids_clothing: MockupCategory.KIDS_CLOTHING,
  accessories: MockupCategory.ACCESSORIES,
  home_and_living: MockupCategory.HOME_LIVING,
};

function toTemplateImage(dto: ProductImageResponseDto): TemplateImage {
  return {
    id: String(dto.id),
    name: dto.name,
    preview: dto.imageUrl,
    category: (dto.template && TEMPLATE_TO_CATEGORY[dto.template]) || MockupCategory.MENS_CLOTHING,
    productType: dto.type,
    productImageId: dto.id,
  };
}

interface MockupGridProps {
  category?: MockupCategory;
  selectedTemplates?: string[];
  onSelectedTemplatesChange?: (templates: string[]) => void;
  searchQuery?: string;
}

export default function MockupGrid({
  category,
  selectedTemplates = [],
  onSelectedTemplatesChange,
  searchQuery = '',
}: MockupGridProps) {
  const [filters, setFilters] = useState<MockupFilterValues>({
    productTypes: [],
    colors: [],
    printAreas: [],
  });

  const apiTemplate = category ? CATEGORY_TO_TEMPLATE[category] : undefined;

  const { data: apiData, isLoading } = useQuery(
    productImagesControllerFindAllOptions({
      query: {
        limit: 100,
        ...(apiTemplate ? { template: apiTemplate as any } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      },
    }),
  );

  const allTemplates = useMemo(() => {
    const items = (apiData as any)?.data?.data ?? (apiData as any)?.data ?? [];
    if (!Array.isArray(items)) return [];
    return items.map(toTemplateImage);
  }, [apiData]);

  const filterTemplates = useCallback(
    (
      templates: TemplateImage[],
      filters: {
        productTypes?: string[];
        colors?: string[];
        printAreas?: string[];
      },
    ): TemplateImage[] => {
      return templates.filter(
        (template) =>
          matchesFilter(template.productType, filters.productTypes) &&
          matchesFilter(template.color, filters.colors) &&
          matchesFilter(template.printArea, filters.printAreas),
      );
    },
    [],
  );

  const filteredTemplates = useMemo(() => {
    return filterTemplates(allTemplates, filters);
  }, [allTemplates, filters, filterTemplates]);

  const handleToggleSelect = (templateId: string) => {
    if (!onSelectedTemplatesChange) return;

    if (selectedTemplates.includes(templateId)) {
      onSelectedTemplatesChange(selectedTemplates.filter((id) => id !== templateId));
    } else {
      onSelectedTemplatesChange([...selectedTemplates, templateId]);
    }
  };

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className='w-full h-full flex flex-col gap-6'>
      {!isSearching && <MockupFilters value={filters} onChange={setFilters} />}

      {isSearching && filteredTemplates.length > 0 && (
        <p className='text-sm text-(--content-neutral-medium) mb-4'>
          {filteredTemplates.length} {filteredTemplates.length === 1 ? 'result' : 'results'}
        </p>
      )}

      <div className='flex-1 overflow-auto min-h-0'>
        {isLoading ? (
          <div className='flex items-center justify-center h-full'>
            <div className='w-8 h-8 border-4 border-(--border-neutral-medium) border-t-transparent rounded-full animate-spin' />
          </div>
        ) : filteredTemplates.length > 0 ? (
          <div className='grid grid-cols-4 gap-3'>
            {filteredTemplates.map((template) => (
              <ImageCard
                key={template.id}
                preview={template.preview}
                name={template.name}
                selected={selectedTemplates.includes(template.id)}
                onClick={() => handleToggleSelect(template.id)}
              />
            ))}
          </div>
        ) : isSearching ? (
          <div className='flex flex-col items-center justify-center h-full gap-2'>
            <Image src='/images/mockup/no-result.png' alt='No results' width={148} height={148} />
            <p className='text-sm text-(--content-neutral-medium)'>No results</p>
          </div>
        ) : (
          <div className='flex flex-col items-center justify-center h-full gap-2'>
            <p className='text-base font-semibold text-(--content-neutral-strong)'>Coming Soon</p>
            <p className='text-sm text-(--content-neutral-medium)'>
              Stay tuned! New mockups are coming soon.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
