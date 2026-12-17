'use client';

import type { Order } from '@/types/order.types';
import OrderEmptyState from './OrderEmptyState';
import OrderGridItem from './OrderGridItem';

interface OrderGridProps {
  orders: Order[];
  selectedIds: string[];
  onSelectItem?: (id: string, selected: boolean) => void;
  onClick?: (order: Order) => void;
}

export default function OrderGrid({ orders, selectedIds, onSelectItem, onClick }: OrderGridProps) {
  if (orders.length === 0) {
    return <OrderEmptyState />;
  }

  return (
    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
      {orders.map((order) => (
        <OrderGridItem
          key={order.id}
          order={order}
          selected={selectedIds.includes(order.id)}
          onSelect={onSelectItem}
          onClick={onClick}
        />
      ))}
    </div>
  );
}
