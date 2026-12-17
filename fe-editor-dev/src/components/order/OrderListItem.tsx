'use client';

import clsx from 'clsx';
import Image from 'next/image';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { Order } from '@/types/order.types';

interface OrderListItemProps {
  order: Order;
  selected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
  onViewDetails?: (order: Order) => void;
}

export default function OrderListItem({
  order,
  selected = false,
  onSelect,
  onViewDetails,
}: OrderListItemProps) {
  const handleCheckboxChange = (checked: boolean) => {
    onSelect?.(order.id, checked);
  };

  return (
    <tr
      className={clsx(
        'border-b border-(--border-neutral-light) transition-colors bg-(--background-common-surface)',
        selected ? 'bg-(--background-primary-subtle)!' : 'hover:bg-(--background-neutral-light)',
      )}
    >
      {/* Checkbox */}
      {/* The design centres the checkbox in its 64px cell both ways; a bare cell
          leaves it on the text baseline and hard against the left padding. */}
      <td className='w-16'>
        <div className='flex items-center justify-center'>
          <Checkbox isSelected={selected} onChange={handleCheckboxChange} />
        </div>
      </td>

      {/* Order Name */}
      <td className='p-3 w-30'>
        <span className='text-xs text-(--content-neutral-strong)'>{order.orderName}</span>
      </td>

      {/* Print File */}
      <td className='p-3 w-20'>
        <div className='relative w-14 h-14'>
          {/* Stacked effect for multiple images */}
          {order.printFileUrls.length > 1 && (
            <div className='absolute top-1 -left-2 w-12 h-12 rounded-lg bg-white border border-(--border-neutral-light) shadow-sm -rotate-10' />
          )}
          {/* Main image */}
          <div className='absolute bottom-0 left-0 w-12 h-12 rounded-lg overflow-hidden bg-(--background-common-canvas) border border-(--border-neutral-light) shadow-sm'>
            {/* `printFile` co the la null — khong co anh thi de o trong thay vi
                tro vao file khong ton tai lam hien icon anh vo. */}
            {order.printFileUrls[0] && (
              <Image
                src={order.printFileUrls[0]}
                alt={order.itemName}
                width={48}
                height={48}
                className='w-full h-full object-cover'
              />
            )}
          </div>
        </div>
      </td>

      {/* Item */}
      <td className='p-3 w-107'>
        <div className='flex flex-col gap-0.5'>
          <span className='text-xs text-(--content-neutral-strong) line-clamp-2'>
            {order.itemName}
          </span>
          <span className='text-xs text-(--content-neutral-medium)'>
            Qty: {order.quantity.toLocaleString()}
          </span>
        </div>
      </td>

      {/* Customer */}
      <td className='p-3 w-50'>
        <div className='flex flex-col gap-0.5'>
          <span className='text-xs text-(--content-neutral-strong)'>{order.customer.name}</span>
          <span className='text-xs text-(--content-neutral-medium)'>{order.customer.email}</span>
        </div>
      </td>

      {/* Date */}
      <td className='p-3 w-40'>
        <span className='text-xs text-(--content-neutral-strong) whitespace-nowrap'>
          {order.date}
        </span>
      </td>

      {/* Action */}
      <td className='p-3 w-30'>
        <button
          type='button'
          onClick={() => onViewDetails?.(order)}
          className='text-xs font-medium text-(--content-primary-default) hover:text-pink-600 transition-colors w-max cursor-pointer'
        >
          View Details
        </button>
      </td>
    </tr>
  );
}
