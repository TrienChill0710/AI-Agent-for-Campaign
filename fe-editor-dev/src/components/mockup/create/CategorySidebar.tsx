'use client';

import clsx from 'clsx';
import { TEMPLATE_CATEGORIES } from '@/constants/mockup.constant';
import { MockupCategory } from '@/enums/mockup.enum';

interface CategorySidebarProps {
  selectedCategory: MockupCategory;
  onSelectCategory: (category: MockupCategory) => void;
}

export default function CategorySidebar({
  selectedCategory,
  onSelectCategory,
}: CategorySidebarProps) {
  return (
    <div className='flex w-62.5 flex-col gap-8 border-r border-(--border-neutral-light) px-3 py-6'>
      <button
        type='button'
        onClick={() => onSelectCategory(MockupCategory.YOUR_PRODUCT_PHOTO)}
        className={clsx(
          'flex w-56.5 items-center rounded-lg p-3 text-left text-sm font-semibold transition-colors cursor-pointer',
          selectedCategory === MockupCategory.YOUR_PRODUCT_PHOTO
            ? 'bg-(--content-neutral-strong) text-(--background-common-canvas)'
            : 'text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
        )}
      >
        Product photo uploaded
      </button>

      <div className='flex flex-col gap-4'>
        <p className='px-3 text-xs font-semibold text-(--content-neutral-medium)'>
          Or you can use our template
        </p>
        <div className='flex flex-col gap-1'>
          {TEMPLATE_CATEGORIES.map((category) => (
            <button
              type='button'
              key={category.id}
              onClick={() => onSelectCategory(category.id)}
              className={clsx(
                'flex w-56.5 items-center rounded-lg p-3 text-left text-sm font-semibold transition-colors cursor-pointer',
                selectedCategory === category.id
                  ? 'bg-(--content-neutral-strong) text-(--background-common-canvas)'
                  : 'text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
              )}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
