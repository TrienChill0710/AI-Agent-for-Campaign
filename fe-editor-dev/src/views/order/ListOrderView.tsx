'use client';

import { CloudUpload, Download, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { DateValue } from 'react-aria-components';
import Pagination from '@/components/common/Pagination';
import StoreSelector from '@/components/common/StoreSelector';
import ViewToggle from '@/components/common/ViewToggle';
import OrderDetailModal from '@/components/order/OrderDetailModal';
import OrderGrid from '@/components/order/OrderGrid';
import OrderTable from '@/components/order/OrderTable';
import RegeneratedModal from '@/components/order/RegeneratedModal';
import RegeneratingModal from '@/components/order/RegeneratingModal';
import Button from '@/components/system/Button/Button';
import DatePicker from '@/components/system/DatePicker/DatePicker';
import SearchField from '@/components/system/SearchField/SearchField';
import toast from '@/components/system/Toast/Toast';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useGeneralModal } from '@/hooks/useModal.hook';
import useOrders from '@/hooks/useOrders.hook';
import usePagination from '@/hooks/usePagination';
import useRegeneratePrintFiles from '@/hooks/useRegeneratePrintFiles.hook';
import { exportOrders, type OrderSortField } from '@/lib/services/order.service';
import { mockStores } from '@/mocks/orders.mock';
import type { Order, OrderFilters, RegeneratedPrintFile, ViewMode } from '@/types/order.types';
import { downloadBlob, downloadFromUrl } from '@/utils/common.util';
import { printFileName, toDateParam } from '@/utils/order.util';

/** Turn back on once there is an API for the shop's store list. */
const SHOW_STORE_SELECTOR = false;

export default function ListOrderView() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const [filters, setFilters] = useState<OrderFilters>({
    search: '',
    storeId: null,
    date: null,
  });

  const { page, pageSize, onChange: setPagination, resetPage } = usePagination();

  // `sortField` holds the API's own `orderBy` values, so no mapping layer is needed.
  const [sortField, setSortField] = useState<OrderSortField>('orderName');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Hold typing back from the API until it pauses for 300ms.
  const debouncedSearch = useDebouncedValue(filters.search, 300);

  // Search, date filter, sorting and paging all happen on the backend; the view
  // no longer filters anything itself.
  const {
    orders,
    pagination: serverPagination,
    isLoading,
    isError,
    refetch,
  } = useOrders({
    page,
    limit: pageSize,
    search: debouncedSearch.trim() || undefined,
    orderBy: sortField,
    orderDirection: sortOrder === 'asc' ? 'ASC' : 'DESC',
    orderCreatedAt: toDateParam(filters.date),
  });

  const [isExporting, setIsExporting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const { mutateAsync: regenerate, isPending: isRegenerating } = useRegeneratePrintFiles();

  // Order detail modal state
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);
  const [showOrderDetail, setShowOrderDetail] = useState(false);

  // General modal hook
  const { handleOpen: openModal, handleClose: closeModal } = useGeneralModal();

  // Handlers
  const resetSelection = () => setSelectedIds([]);

  const handleSearchChange = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));
    resetPage();
    resetSelection();
  };

  const handleStoreChange = (storeId: string | null) => {
    setFilters((prev) => ({ ...prev, storeId }));
    resetPage();
    resetSelection();
  };

  const handleDateChange = (date: DateValue | null) => {
    setFilters((prev) => ({ ...prev, date }));
    resetPage();
    resetSelection();
  };

  const handlePaginationChange = (nextPage: number, nextPageSize: number) => {
    setPagination(nextPage, nextPageSize);
    resetSelection();
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedIds(orders.map((order) => order.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectItem = (id: string, selected: boolean) => {
    if (selected) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    }
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field as OrderSortField);
      setSortOrder('asc');
    }

    // Re-sorting changes both the order and the contents of the page, so a kept
    // selection would let the user act on rows they can no longer see.
    resetPage();
    resetSelection();
  };

  const handleViewDetails = (order: Order) => {
    setDetailOrderId(Number(order.id));
    setShowOrderDetail(true);
  };

  const handleCloseOrderDetail = () => {
    setShowOrderDetail(false);
    setDetailOrderId(null);
  };

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const { blob, filename } = await exportOrders({
        search: debouncedSearch.trim() || undefined,
        orderCreatedAt: toDateParam(filters.date),
      });

      downloadBlob(blob, filename);
      toast.success('Export successfully', filename);
    } catch {
      toast.danger('Export failed', 'Could not export orders. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeselect = () => {
    setSelectedIds([]);
  };

  const downloadRegenerated = async (files: RegeneratedPrintFile[]) => {
    closeModal();
    let failed = 0;

    for (const file of files) {
      const name = file.printFile.split('/').pop()?.split('?')[0] || `print-file-${file.id}`;
      try {
        await downloadFromUrl(file.printFile, name);
      } catch {
        failed += 1;
      }
    }

    if (failed === files.length) {
      toast.danger('Download failed', 'Could not download the print files. Please try again.');
    } else if (failed > 0) {
      toast.warn('Partially downloaded', `${files.length - failed}/${files.length} files saved.`);
    } else {
      toast.success('Download successfully', `${files.length} print file(s) saved.`);
    }
  };

  // The request is owned here rather than inside the modal: the modal unmounts
  // as soon as it is swapped out, and an in-flight request tied to its lifetime
  // would have its result thrown away.
  const handleRegenerate = async () => {
    if (isRegenerating) return;

    const count = selectedIds.length;
    openModal({
      title: '',
      width: 522,
      component: <RegeneratingModal orderCount={count} onCancel={closeModal} />,
    });

    try {
      // `isSelectedAll` covers every order matching the current filters, across
      // pages — while the header checkbox only ticks the rows on screen. Sending
      // the flag on a partial page would rebuild orders the user never saw, so
      // it goes out only when the selection really is the whole result set.
      const totalRecords = serverPagination?.totalRecords ?? 0;
      const files = await regenerate(
        totalRecords > 0 && selectedIds.length === totalRecords
          ? { isSelectedAll: true }
          : { orderIds: selectedIds.map(Number) },
      );
      closeModal();
      openModal({
        title: '',
        width: 500,
        component: (
          <RegeneratedModal
            orderCount={files.length || count}
            onDownload={() => downloadRegenerated(files)}
            onClose={closeModal}
          />
        ),
      });
    } catch {
      closeModal();
      toast.danger('Regenerate failed', 'Could not rebuild the print files. Please try again.');
    }
  };

  const handleDownload = async () => {
    if (isDownloading) return;

    const files = orders
      .filter((order) => selectedIds.includes(order.id))
      .flatMap((order) => order.printFileUrls.map((url) => ({ order, url })));

    if (files.length === 0) {
      toast.warn('Nothing to download', 'The selected orders have no print file yet.');
      return;
    }

    setIsDownloading(true);
    let failed = 0;

    for (const { order, url } of files) {
      try {
        await downloadFromUrl(url, printFileName(order, url));
      } catch {
        failed += 1;
      }
    }

    setIsDownloading(false);

    if (failed === files.length) {
      toast.danger('Download failed', 'Could not download the print files. Please try again.');
    } else if (failed > 0) {
      toast.warn('Partially downloaded', `${files.length - failed}/${files.length} files saved.`);
    } else {
      toast.success('Download successfully', `${files.length} print file(s) saved.`);
    }
  };

  return (
    <div className='flex flex-col h-full bg-(--background-common-surface)'>
      <div className='flex flex-col gap-6 p-6 pt-4'>
        {/* The page title lives in the top navigation now. Three equal columns
            rather than `justify-between`, so the toggle stays centred on the
            row no matter how wide the Export label grows. */}
        <div className='grid grid-cols-3 items-center'>
          <span aria-hidden='true' />

          <div className='flex justify-center'>
            <ViewToggle value={viewMode} onChange={setViewMode} />
          </div>

          <div className='flex justify-end'>
            <Button
              variant='outline'
              color='neutral'
              size='medium'
              icon='left'
              iconElement={<CloudUpload size={20} />}
              onPress={handleExport}
              isDisabled={isExporting}
            >
              {isExporting ? 'Exporting…' : 'Export'}
            </Button>
          </div>
        </div>

        <div className='flex items-center gap-6'>
          <div className='flex-1'>
            <SearchField
              placeholder='Search order, customer name, email'
              value={filters.search}
              onChange={handleSearchChange}
              className='w-63.5!'
            />
          </div>
          <div className='flex-1 flex items-center justify-end gap-4'>
            {selectedIds.length > 0 ? (
              <>
                <div className='flex items-center gap-2'>
                  <span className='text-sm text-(--content-neutral-medium)'>
                    {selectedIds.length} selected
                  </span>
                  <div className='w-px h-5 bg-(--border-neutral-light)' />
                  <button
                    type='button'
                    onClick={handleDeselect}
                    className='text-sm font-medium text-(--content-primary-default) hover:text-(--content-primary-default) transition-colors cursor-pointer'
                  >
                    Deselect
                  </button>
                </div>
                <div className='flex items-center gap-2'>
                  <Button
                    variant='outline'
                    color='neutral'
                    size='medium'
                    icon='left'
                    iconElement={<RefreshCw size={20} />}
                    onPress={handleRegenerate}
                  >
                    Regenerate
                  </Button>
                  <Button
                    variant='outline'
                    color='neutral'
                    size='medium'
                    icon='left'
                    iconElement={<Download size={20} />}
                    onPress={handleDownload}
                    isDisabled={isDownloading}
                  >
                    {isDownloading ? 'Downloading…' : 'Download'}
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Hidden for now: the store list still comes from mockStores.
                    Restore once the backend returns the shop's real stores. */}
                {SHOW_STORE_SELECTOR && (
                  <StoreSelector
                    value={filters.storeId}
                    onChange={handleStoreChange}
                    stores={mockStores}
                    placeholder='Store: All'
                  />
                )}
                <DatePicker
                  value={filters.date}
                  onChange={handleDateChange}
                  isClearable
                  className='w-50'
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Table mode scrolls inside itself, so this block is locked; grid mode is
          as tall as its content and still needs to scroll here. */}
      <div
        className={`flex-1 min-h-0 relative px-6 ${
          viewMode === 'list' ? 'overflow-hidden' : 'overflow-auto'
        }`}
      >
        {isLoading ? (
          <div className='h-full rounded-xl bg-(--background-neutral-subtle) animate-pulse' />
        ) : isError ? (
          <div className='flex flex-col items-center justify-center gap-3 h-full rounded-xl border border-(--border-neutral-light)'>
            <p className='t14-regular text-(--content-neutral-medium)'>
              Could not load orders. Please try again.
            </p>
            <Button variant='outline' color='neutral' size='small' onPress={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : viewMode === 'list' ? (
          <div className='bg-(--background-common-surface) overflow-hidden h-full border border-(--border-neutral-light) rounded-xl'>
            <OrderTable
              orders={orders}
              selectedIds={selectedIds}
              onSelectAll={handleSelectAll}
              onSelectItem={handleSelectItem}
              onViewDetails={handleViewDetails}
              sortField={sortField}
              sortOrder={sortOrder}
              onSort={handleSort}
            />
          </div>
        ) : (
          <OrderGrid
            orders={orders}
            selectedIds={selectedIds}
            onSelectItem={handleSelectItem}
            onClick={handleViewDetails}
          />
        )}
      </div>

      <div className='pt-3 px-6 pb-6 bg-(--background-common-surface)'>
        <Pagination
          current={page}
          pageSize={pageSize}
          total={serverPagination.totalRecords}
          onChange={handlePaginationChange}
        />
      </div>

      <OrderDetailModal
        open={showOrderDetail}
        onClose={handleCloseOrderDetail}
        orderId={detailOrderId}
      />
    </div>
  );
}
