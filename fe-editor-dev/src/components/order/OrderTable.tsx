'use client';

import clsx from 'clsx';
import { ArrowUpDown } from 'lucide-react';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import type { Order } from '@/types/order.types';
import OrderEmptyState from './OrderEmptyState';
import OrderListItem from './OrderListItem';

interface OrderTableProps {
  orders: Order[];
  selectedIds: string[];
  onSelectAll?: (selected: boolean) => void;
  onSelectItem?: (id: string, selected: boolean) => void;
  onViewDetails?: (order: Order) => void;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
}

interface TableHeaderProps {
  label: string;
  field?: string;
  sortable?: boolean;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  className?: string;
}

function TableHeader({
  label,
  field,
  sortable = false,
  sortField,
  sortOrder: _sortOrder,
  onSort,
  className,
}: TableHeaderProps) {
  const _isActive = sortField === field;

  const handleClick = () => {
    if (sortable && field && onSort) {
      onSort(field);
    }
  };

  return (
    <th
      className={clsx(
        'p-3 text-left text-xs font-bold text-(--content-neutral-medium)',
        sortable && 'cursor-pointer hover:text-(--content-neutral-strong)',
        className,
      )}
      onClick={handleClick}
    >
      <div className='flex items-center gap-1'>
        {label}
        {sortable && <ArrowUpDown size={12} />}
      </div>
    </th>
  );
}

export default function OrderTable({
  orders,
  selectedIds,
  onSelectAll,
  onSelectItem,
  onViewDetails,
  sortField,
  sortOrder,
  onSort,
}: OrderTableProps) {
  const allSelected = orders.length > 0 && selectedIds.length === orders.length;
  const someSelected = selectedIds.length > 0 && selectedIds.length < orders.length;

  const handleSelectAll = (checked: boolean) => {
    onSelectAll?.(checked);
  };

  return (
    // The table owns its scroll rather than the block above it, so the toolbar
    // and the pager stay put while only the rows move.
    <div className='overflow-auto h-full'>
      {/* No `h-full` on the table: the browser would share the spare height out
          across the rows, stretching a short list and centring its content. */}
      <table className='w-full'>
        <thead className='border-b border-(--border-neutral-light)'>
          <tr>
            <th className='w-16'>
              <div className='flex items-center justify-center'>
                <Checkbox
                  isSelected={allSelected}
                  isIndeterminate={someSelected}
                  onChange={handleSelectAll}
                />
              </div>
            </th>
            {/* `field` carries the exact value the API expects for `orderBy`. */}
            <TableHeader
              label='Order Name'
              field='orderName'
              sortable
              sortField={sortField}
              sortOrder={sortOrder}
              onSort={onSort}
              className='w-30' // design-allow-arbitrary: legacy layout/styling
            />
            <TableHeader label='Print file' className='w-20' />
            <TableHeader label='Item' className='w-107' />
            <TableHeader label='Customer' className='w-50' />
            {/* Sorting by date is hidden for now — the design sorts by order name
                only. The API still accepts `orderBy=orderCreatedAt` to restore it. */}
            <TableHeader
              label='Date'
              sortField={sortField}
              sortOrder={sortOrder}
              onSort={onSort}
              className='w-40'
            />
            <TableHeader label='' className='w-30' />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <OrderListItem
              key={order.id}
              order={order}
              selected={selectedIds.includes(order.id)}
              onSelect={onSelectItem}
              onViewDetails={onViewDetails}
            />
          ))}
        </tbody>
      </table>

      {orders.length === 0 && <OrderEmptyState />}
    </div>
  );
}
