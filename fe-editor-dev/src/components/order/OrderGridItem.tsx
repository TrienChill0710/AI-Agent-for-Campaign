'use client';

import clsx from 'clsx';
import Image from 'next/image';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { Order } from '@/types/order.types';

interface OrderGridItemProps {
  order: Order;
  selected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
  onClick?: (order: Order) => void;
}

export default function OrderGridItem({
  order,
  selected = false,
  onSelect,
  onClick,
}: OrderGridItemProps) {
  const handleCheckboxChange = (checked: boolean) => {
    onSelect?.(order.id, checked);
  };

  const handleClick = () => {
    onClick?.(order);
  };

  const renderImages = () => {
    const images = order.printFileUrls || [];

    if (images.length === 0) {
      return (
        <div className='relative w-full h-full'>
          <Image
            src='/images/video.png'
            alt={order.itemName}
            objectFit='fill'
            fill
            className='object-contain w-full h-full'
          />
        </div>
      );
    }

    if (images.length === 1) {
      return (
        <div className='relative w-full h-full'>
          <Image src={images[0]} alt={order.itemName} fill className='object-cover w-full h-full' />
        </div>
      );
    }

    if (images.length === 2) {
      return (
        <div className='grid grid-rows-2 w-full h-full gap-0.5'>
          {images.map((img, idx) => (
            <div key={idx} className='relative w-full h-full'>
              <Image
                src={img}
                alt={`${order.itemName}-${idx}`}
                fill
                className='object-cover w-full h-full'
              />
            </div>
          ))}
        </div>
      );
    }

    if (images.length === 3) {
      return (
        <div className='grid grid-rows-2 w-full h-full gap-0.5'>
          <div className='relative w-full h-full'>
            <Image
              src={images[0]}
              alt={`${order.itemName}-0`}
              fill
              className='object-cover w-full h-full'
            />
          </div>
          <div className='grid grid-cols-2 w-full h-full gap-0.5'>
            <div className='relative w-full h-full'>
              <Image
                src={images[1]}
                alt={`${order.itemName}-1`}
                fill
                className='object-cover w-full h-full'
              />
            </div>
            <div className='relative w-full h-full'>
              <Image
                src={images[2]}
                alt={`${order.itemName}-2`}
                fill
                className='object-cover w-full h-full'
              />
            </div>
          </div>
        </div>
      );
    }

    const hasMore = images.length > 4;
    const moreCount = images.length - 3;

    return (
      <div className='grid grid-cols-2 grid-rows-2 w-full h-full gap-0.5'>
        {images.slice(0, 4).map((img, idx) => (
          <div key={idx} className='relative w-full h-full'>
            <Image
              src={img}
              alt={`${order.itemName}-${idx}`}
              fill
              className='object-cover w-full h-full'
            />
            {idx === 3 && hasMore && (
              <div className='absolute inset-0 flex items-center justify-center bg-black/60 text-white font-medium text-lg'>
                +{moreCount}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div
      onClick={handleClick}
      className={clsx(
        'flex flex-col gap-3 border rounded-xl overflow-hidden cursor-pointer transition-colors p-5',
        selected
          ? 'border-(--border-primary-default) bg-(--background-primary-subtle)!'
          : 'bg-(--background-common-surface) border-(--border-neutral-light) hover:border-(--border-primary-default)',
      )}
    >
      {/* Header: checkbox + order name + qty */}
      <div className='flex items-center gap-2'>
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox isSelected={selected} onChange={handleCheckboxChange} />
        </div>
        <span className='flex-1 text-xs text-(--content-neutral-strong) truncate'>
          {order.orderName}
        </span>
        <span className='text-xs text-(--content-neutral-medium) shrink-0'>
          Qty: {order.quantity.toLocaleString()}
        </span>
      </div>

      {/* Image */}
      <div className='aspect-square bg-(--background-common-canvas) rounded-2xl border border-(--border-neutral-light) overflow-hidden'>
        {renderImages()}
      </div>

      {/* Item name */}
      <p className='text-sm font-medium text-(--content-neutral-strong) line-clamp-2'>
        {order.itemName}
      </p>
    </div>
  );
}
