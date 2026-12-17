'use client';

import dayjs from 'dayjs';
import Pagination from '@/components/common/Pagination';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import { useBillingHistory } from '@/hooks/useBillingHistory';
import usePagination from '@/hooks/usePagination';
import { formatExactCurrency } from '@/utils/pricing.util';

function formatPeriod(periodStart: string, periodEnd: string): string {
  return `${dayjs(periodStart).format('MMM D')} – ${dayjs(periodEnd).format('MMM D, YYYY')}`;
}

/**
 * Paginated list of settled billing cycles. Section-local state and error
 * handling — a failure here never affects the rest of `/pricing`.
 */
export default function PricingBillingHistory() {
  const { page, pageSize, onChange: handlePaginationChange } = usePagination();

  const { items, totalRecords, isLoading, isError, refetch } = useBillingHistory(page, pageSize);

  return (
    <section className='flex w-full flex-col gap-4 rounded-(--radius-24) border border-(--border-neutral-light) bg-(--background-common-surface) p-8'>
      <Text as='h3' size='20' weight='semibold' className='tracking-tight'>
        Billing history
      </Text>

      {isError ? (
        <div className='flex flex-col items-center gap-3 py-10'>
          <Text size='14' color='muted'>
            We couldn't load your billing history.
          </Text>
          <Button variant='outline' color='neutral' size='small' onPress={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className='flex flex-col gap-2' role='status' aria-label='Loading billing history'>
          {['skeleton-1', 'skeleton-2', 'skeleton-3'].map((key) => (
            <div
              key={key}
              className='h-12 animate-pulse rounded-(--radius-16) bg-(--background-neutral-light)'
            />
          ))}
        </div>
      ) : totalRecords === 0 ? (
        <div className='flex flex-col items-center gap-1 py-10'>
          <Text size='14' weight='medium'>
            No charges yet
          </Text>
          <Text size='12' color='muted'>
            Your settled billing cycles will show up here.
          </Text>
        </div>
      ) : (
        <>
          <div className='overflow-auto'>
            <table className='w-full'>
              <thead className='border-b border-(--border-neutral-light)'>
                <tr>
                  <th scope='col' className='p-3 text-left'>
                    <Text size='12' weight='semibold' color='muted'>
                      Period
                    </Text>
                  </th>
                  <th scope='col' className='p-3 text-right'>
                    <Text size='12' weight='semibold' color='muted'>
                      Items in cycle
                    </Text>
                  </th>
                  <th scope='col' className='p-3 text-right'>
                    <Text size='12' weight='semibold' color='muted'>
                      Extra items
                    </Text>
                  </th>
                  <th scope='col' className='p-3 text-right'>
                    <Text size='12' weight='semibold' color='muted'>
                      Total charged
                    </Text>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.id}
                    className='border-b border-(--border-neutral-light) last:border-0'
                  >
                    <td className='p-3'>
                      <Text size='14'>{formatPeriod(row.periodStart, row.periodEnd)}</Text>
                    </td>
                    <td className='p-3 text-right'>
                      <Text size='14'>{row.itemsInCycle.toLocaleString('en-US')}</Text>
                    </td>
                    <td className='p-3 text-right'>
                      <Text size='14'>{row.extraItems.toLocaleString('en-US')}</Text>
                    </td>
                    <td className='p-3 text-right'>
                      <Text size='14' weight='semibold'>
                        {formatExactCurrency(row.totalCost)}
                      </Text>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            current={page}
            pageSize={pageSize}
            total={totalRecords}
            onChange={handlePaginationChange}
          />
        </>
      )}
    </section>
  );
}
