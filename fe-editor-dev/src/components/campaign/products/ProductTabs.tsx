'use client';

import { Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import type { CampaignProduct } from '@/types/campaign.types';

const tabThumbClass =
  'h-6 w-6 shrink-0 rounded-sm border border-(--border-neutral-light) object-cover';

interface ProductTabsProps {
  products: CampaignProduct[];
  activeProductId?: string;
  onSelect: (productId: string) => void;
}

export default function ProductTabs({ products, activeProductId, onSelect }: ProductTabsProps) {
  return (
    <div className='flex shrink-0 items-stretch overflow-x-auto border-t border-(--border-neutral-light) bg-(--background-neutral-light)'>
      {products.map((product) => {
        const isActive = product.id === activeProductId;
        return (
          <button
            key={product.id}
            type='button'
            className={`flex w-62.5 shrink-0 cursor-pointer items-center border-r border-(--border-neutral-light) px-6 py-3 ${
              isActive ? 'bg-(--background-common-inverse)' : 'bg-transparent'
            }`}
            onClick={() => onSelect(product.id)}
          >
            <span className='flex min-w-0 items-center gap-2'>
              {product.thumbnail ? (
                <Image
                  width={24}
                  height={24}
                  unoptimized
                  className={tabThumbClass}
                  src={product.thumbnail}
                  alt=''
                />
              ) : (
                <span
                  className={`${tabThumbClass} flex items-center justify-center bg-(--background-neutral-light) text-(--content-neutral-medium)`}
                  aria-hidden='true'
                >
                  <ImageIcon size={12} />
                </span>
              )}
              <span
                className={`truncate t12-medium ${
                  isActive ? 'text-(--content-neutral-strong)' : 'text-(--content-neutral-medium)'
                }`}
              >
                {product.name}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
