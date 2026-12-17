'use client';

import { X } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import FilterDropdown from '@/components/common/FilterDropdown';
import { FilterType } from '@/enums/mockup.enum';
import type {
  FilterOption,
  MockupFilterValues,
  SelectedFilter,
} from '@/interfaces/mockup.interface';
import { COLOR_OPTIONS, PRINT_AREA_OPTIONS, PRODUCT_TYPE_OPTIONS } from '@/mocks/mockup';

interface MockupFiltersProps {
  value: MockupFilterValues;
  onChange: (filters: MockupFilterValues) => void;
}

export default function MockupFilters({ value, onChange }: MockupFiltersProps) {
  const { productTypes, colors, printAreas } = value;

  const setProductTypes = (types: string[]) => {
    onChange({ ...value, productTypes: types });
  };

  const setColors = (newColors: string[]) => {
    onChange({ ...value, colors: newColors });
  };

  const setPrintAreas = (areas: string[]) => {
    onChange({ ...value, printAreas: areas });
  };

  const parseFilterOptions = useCallback(
    (ids: string[], options: FilterOption[], type: FilterType): SelectedFilter[] => {
      return ids
        .map((id) => {
          const option = options.find((opt) => opt.id === id);
          if (!option) return null;
          const filter: SelectedFilter = { type, id, label: option.label };
          if (option.color) filter.color = option.color;
          return filter;
        })
        .filter((item): item is SelectedFilter => item !== null);
    },
    [],
  );

  const selectedFilters: SelectedFilter[] = useMemo(
    () => [
      ...parseFilterOptions(productTypes, PRODUCT_TYPE_OPTIONS, FilterType.PRODUCT_TYPE),
      ...parseFilterOptions(colors, COLOR_OPTIONS, FilterType.COLOR),
      ...parseFilterOptions(printAreas, PRINT_AREA_OPTIONS, FilterType.PRINT_AREA),
    ],
    [productTypes, colors, printAreas, parseFilterOptions],
  );

  const handleRemoveFilter = (filter: SelectedFilter) => {
    switch (filter.type) {
      case FilterType.PRODUCT_TYPE:
        setProductTypes(productTypes.filter((id) => id !== filter.id));
        break;
      case FilterType.COLOR:
        setColors(colors.filter((id) => id !== filter.id));
        break;
      case FilterType.PRINT_AREA:
        setPrintAreas(printAreas.filter((id) => id !== filter.id));
        break;
    }
  };

  const handleClearAll = () => {
    onChange({ productTypes: [], colors: [], printAreas: [] });
  };

  return (
    <>
      <div className='flex items-center shrink-0'>
        <FilterDropdown
          label='Product type'
          options={PRODUCT_TYPE_OPTIONS}
          value={productTypes}
          onChange={setProductTypes}
        />
      </div>

      {selectedFilters.length > 0 && (
        <div className='flex items-center gap-3 mb-6 shrink-0'>
          <span className='t12-medium text-(--content-neutral-medium)'>Selected filters:</span>
          <div className='flex items-center gap-2 flex-wrap'>
            {selectedFilters.map((filter) => (
              <div
                key={`${filter.type}-${filter.id}`}
                className='flex items-center gap-2 px-1.75 py-0.75 bg-(--background-common-canvas) border border-(--border-neutral-light) rounded-sm' // design-allow-arbitrary: legacy layout/styling
              >
                {filter.color && (
                  <div
                    className={`w-4 h-4 rounded-full shrink-0 ${filter.id === 'white' ? 'border border-(--border-neutral-light)' : ''}`}
                    style={{ backgroundColor: filter.color }}
                  />
                )}
                <span className='t12-medium leading-4 text-(--content-neutral-medium)'>
                  {filter.label}
                </span>
                <button
                  type='button'
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleRemoveFilter(filter)}
                  className='text-(--content-neutral-medium) hover:text-(--content-neutral-strong) transition-colors cursor-pointer'
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <button
            type='button'
            onClick={handleClearAll}
            className='text-sm text-(--content-primary-default) font-medium hover:opacity-80 transition-opacity cursor-pointer border-b border-(--border-primary-default)'
          >
            Clear all
          </button>
        </div>
      )}
    </>
  );
}
