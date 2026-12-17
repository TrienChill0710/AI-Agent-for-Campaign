'use client';

import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { type JSX, useCallback, useRef, useState } from 'react';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import toast from '@/components/system/Toast/Toast';
import useOrderDetail from '@/hooks/useOrderDetail.hook';
import { downloadFromUrl } from '@/utils/common.util';
import useRegeneratePrintFiles from '@/hooks/useRegeneratePrintFiles.hook';
import { campaignLabel, formatShippingAddress, printFileName } from '@/utils/order.util';
import CustomerInfo from './CustomerInfo';
import OrderItemCard from './OrderItemCard';
import type { ProductOption } from './ProductOptions';

interface OrderDetailModalProps {
  open: boolean;
  onClose: () => void;
  orderId: number | null;
}

const toProductOptions = (properties: { name: string; value: string }[]): ProductOption[] =>
  properties.map((property) => ({ label: property.name, value: property.value }));

export default function OrderDetailModal({
  open,
  onClose,
  orderId,
}: OrderDetailModalProps): JSX.Element {
  const [currentIndex, setCurrentIndex] = useState(0);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const { order, isLoading, isError } = useOrderDetail(open ? orderId : null);
  const { mutateAsync: regenerate, isPending: isRegenerating } = useRegeneratePrintFiles();
  const items = order?.items ?? [];

  const scrollToItem = useCallback(
    (index: number) => {
      const targetIndex = Math.max(0, Math.min(index, items.length - 1));
      setCurrentIndex(targetIndex);

      itemRefs.current[targetIndex]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [items.length],
  );

  const handlePrevItem = useCallback(
    () => scrollToItem(currentIndex - 1),
    [currentIndex, scrollToItem],
  );

  const handleNextItem = useCallback(
    () => scrollToItem(currentIndex + 1),
    [currentIndex, scrollToItem],
  );

  // `ProductImagePreview` hands up the URL on screen because it owns
  // `currentIndex`; the modal only knows the whole list and cannot tell which
  // face is showing.
  const handleDownloadPrintFile = useCallback(
    async (url: string) => {
      if (!order) return;

      try {
        await downloadFromUrl(url, printFileName(order, url));
        toast.success('Download successfully', 'Print file saved.');
      } catch {
        toast.danger('Download failed', 'Could not download this print file. Please try again.');
      }
    },
    [order],
  );

  // Rebuilds the print file of this one order. The hook invalidates the detail
  // query, so the preview picks up the new URL without closing the modal.
  const handleRegeneratePrintFile = useCallback(async () => {
    if (!order || isRegenerating) return;

    try {
      await regenerate({ orderIds: [Number(order.id)] });
      toast.success('Print file regenerated', 'The new file is ready.');
    } catch {
      toast.danger('Regenerate failed', 'Could not rebuild this print file. Please try again.');
    }
  }, [order, isRegenerating, regenerate]);

  return (
    <Dialog.Root
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={1180}
    >
      <Dialog.Content>
        <div className='rounded-lg overflow-hidden bg-(--background-common-canvas)'>
          <header className='flex items-center justify-between px-2 py-4 border-b border-(--border-neutral-light) bg-(--background-common-canvas)'>
            <div className='flex items-center gap-2'>
              <IconButton size='48' icon={<X size={24} />} onPress={onClose} aria-label='Close' />
              <h2 className='t24-semibold text-(--content-neutral-strong)'>
                {order?.orderName ?? ''}
              </h2>
            </div>
            <div className='flex items-center gap-3'>
              <IconButton
                size='48'
                icon={<ChevronUp size={24} />}
                onPress={handleNextItem}
                isDisabled={currentIndex >= items.length - 1}
                aria-label='Next item'
              />
              <div className='w-px h-6 bg-(--border-neutral-light)' />
              <IconButton
                size='48'
                icon={<ChevronDown size={24} />}
                onPress={handlePrevItem}
                isDisabled={currentIndex <= 0}
                aria-label='Previous item'
              />
            </div>
          </header>

          {isLoading && (
            <p className='p-6 text-sm text-(--content-neutral-medium)'>Loading order…</p>
          )}

          {isError && (
            <p className='p-6 text-sm text-(--content-danger-default)'>
              Could not load this order. Please close and try again.
            </p>
          )}

          {order && (
            <div className='flex gap-6 p-6'>
              <CustomerInfo
                name={order.customer.name}
                email={order.customer.email}
                phone={order.customer.phone || undefined}
                address={formatShippingAddress(order.shippingAddress) || undefined}
                orderedAt={order.date}
              />

              <main className='flex-1 max-h-(--max-height-order-modal) overflow-auto'>
                <section className='space-y-6'>
                  {items.map((item, index) => (
                    <div
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[index] = el;
                      }}
                    >
                      <OrderItemCard
                        title={item.title || item.name}
                        campaign={
                          item.sku || item.product?.productType
                            ? {
                                name: campaignLabel(item),
                                sku: item.sku ?? '',
                                productType: item.product?.productType ?? '',
                              }
                            : undefined
                        }
                        printFiles={[
                          {
                            images: order.printFileUrls,
                            options: toProductOptions(item.properties ?? []),
                          },
                        ]}
                        onDownloadPrintFile={handleDownloadPrintFile}
                        onRegeneratePrintFile={handleRegeneratePrintFile}
                      />
                    </div>
                  ))}
                </section>
              </main>
            </div>
          )}
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
