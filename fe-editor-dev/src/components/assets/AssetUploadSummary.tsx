'use client';

import { ChevronDown, CircleCheck, Info, LoaderCircle, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import type { UploadFile, UploadFileStatus } from '@/components/upload/UploadFileList';
import { withCount } from '@/utils/assetSearch.util';

const UPLOAD_ERROR = 'Unable to upload';

interface SummaryRow {
  id: string;
  name: string;
  status: UploadFileStatus;
  file?: File;
  reason?: string;
  destination?: string;
  collectionId?: number;
  folderCount?: number;
  fileIds: string[];
}

const isActive = (status: UploadFileStatus) => status === 'pending' || status === 'uploading';

const folderOf = (file?: File) => {
  const path = file?.webkitRelativePath;
  const slash = path ? path.indexOf('/') : -1;
  return slash > 0 ? path?.slice(0, slash) : undefined;
};

const groupStatus = (files: UploadFile[]): UploadFileStatus => {
  const live = files.filter((file) => file.status !== 'cancelled');
  if (live.length === 0) return 'cancelled';
  if (live.some((file) => isActive(file.status))) return 'uploading';
  if (live.some((file) => file.status === 'error')) return 'error';
  return 'success';
};

export function summaryRows(files: UploadFile[]): SummaryRow[] {
  const folders = new Map<string, UploadFile[]>();
  const order: Array<UploadFile | string> = [];
  for (const file of files) {
    const folder = folderOf(file.file);
    if (!folder) {
      order.push(file);
    } else if (folders.has(folder)) {
      folders.get(folder)?.push(file);
    } else {
      folders.set(folder, [file]);
      order.push(folder);
    }
  }
  return order.map((entry) => {
    if (typeof entry !== 'string') return { ...entry, fileIds: [entry.id] };
    const members = folders.get(entry) ?? [];
    return {
      id: `folder:${entry}`,
      name: entry,
      status: groupStatus(members),
      reason: members.find((file) => file.status === 'error')?.reason,
      destination: members.find((file) => file.destination)?.destination,
      collectionId: members.find((file) => file.collectionId !== undefined)?.collectionId,
      folderCount: members.length,
      fileIds: members.map((file) => file.id),
    };
  });
}

export function summaryTitle(rows: SummaryRow[]) {
  const live = rows.filter((row) => row.status !== 'cancelled');
  const active = live.filter((row) => isActive(row.status)).length;
  if (active) return `Upload ${withCount(active, 'item')}`;
  const failed = live.filter((row) => row.status === 'error').length;
  const done = live.length - failed;
  if (failed === 0) return `${withCount(done, 'upload')} complete`;
  if (done === 0) return `${withCount(failed, 'upload')} failed`;
  return `${done} completed, ${failed} failed`;
}

interface AssetUploadSummaryProps {
  files: UploadFile[];
  destination?: string;
  collectionHref?: (collectionId: number) => string;
  onClose: () => void;
  onCancel?: (ids: string[]) => void;
}

export default function AssetUploadSummary(props: AssetUploadSummaryProps) {
  return props.files.length > 0 ? <SummaryPanel {...props} /> : null;
}

function SummaryPanel({
  files,
  destination,
  collectionHref,
  onClose,
  onCancel,
}: AssetUploadSummaryProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const rows = summaryRows(files);
  const requestClose = () =>
    rows.some((row) => isActive(row.status)) ? setIsConfirmOpen(true) : onClose();

  return (
    <div className='absolute right-3 bottom-3 z-50 flex w-85 flex-col overflow-hidden rounded-(--radius-14) border border-(--border-neutral-light) bg-(--background-common-surface) shadow-(--effect-elevation-bottom-200)'>
      <div
        className={`flex items-center gap-1 py-3 pr-3 pl-4 ${
          collapsed ? '' : 'border-b border-(--border-neutral-light)'
        }`}
      >
        <span className='t14-semibold min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
          {summaryTitle(rows)}
        </span>
        <div className='flex items-center gap-2'>
          <HeaderButton
            label={collapsed ? 'Expand uploads' : 'Collapse uploads'}
            onPress={() => setCollapsed((value) => !value)}
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${collapsed ? 'rotate-180' : ''}`}
            />
          </HeaderButton>
          <HeaderButton label='Close' onPress={requestClose}>
            <X size={16} />
          </HeaderButton>
        </div>
      </div>

      {!collapsed && (
        <div className='flex max-h-80 flex-col gap-4 overflow-y-auto p-4'>
          {rows.map((row) => (
            <SummaryRowView
              key={row.id}
              row={row}
              destination={destination}
              collectionHref={collectionHref}
              onCancel={onCancel ? () => onCancel(row.fileIds) : undefined}
            />
          ))}
        </div>
      )}

      <Dialog.Root
        isOpen={isConfirmOpen}
        onOpenChange={(open) => !open && setIsConfirmOpen(false)}
        width={522}
      >
        <Dialog.Content aria-label='Cancel all uploads'>
          <Dialog.Body>
            <div className='flex flex-col gap-4 p-6'>
              <div className='t24-semibold text-(--content-neutral-strong)'>
                Cancel all uploads?
              </div>
              <p className='text-sm font-normal text-(--content-neutral-medium)'>
                Your uploads are not complete. Would you like to cancel all uploads?
              </p>
            </div>
          </Dialog.Body>
          <Dialog.Footer className='border-t-0! pt-0! gap-3!'>
            <Button
              variant='outline'
              color='neutral'
              size='small'
              onPress={() => {
                setIsConfirmOpen(false);
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button
              variant='fill'
              color='primary'
              size='small'
              onPress={() => setIsConfirmOpen(false)}
            >
              Continue uploads
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

function HeaderButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type='button'
      aria-label={label}
      onClick={onPress}
      className='flex size-6 cursor-pointer items-center justify-center rounded-(--radius-8) text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong)'
    >
      {children}
    </button>
  );
}

function SummaryRowView({
  row,
  destination,
  collectionHref,
  onCancel,
}: {
  row: SummaryRow;
  destination?: string;
  collectionHref?: (collectionId: number) => string;
  onCancel?: () => void;
}) {
  const cancelled = row.status === 'cancelled';
  const canCancel = Boolean(onCancel) && isActive(row.status);
  const error = row.status === 'error' ? (row.reason ?? UPLOAD_ERROR) : undefined;
  const target = row.destination ?? destination;

  return (
    <div className='group flex items-center gap-3'>
      <RowPicture row={row} />
      <div className='flex min-w-0 flex-1 items-center gap-3'>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          <div className='flex min-w-0 items-center gap-1.5'>
            <span className='t14-semibold truncate text-(--content-neutral-strong)'>
              {row.name}
            </span>
            {row.folderCount !== undefined && (
              <>
                <span className='size-1 shrink-0 rounded-full bg-(--content-neutral-light)' />
                <span className='t12-regular shrink-0 text-(--content-neutral-medium)'>
                  {withCount(row.folderCount, 'item')}
                </span>
              </>
            )}
          </div>
          {!cancelled &&
            (error ? (
              <span className='t12-regular truncate text-(--content-danger-default)'>{error}</span>
            ) : (
              target && (
                <span className='t12-regular truncate text-(--content-neutral-medium)'>
                  Uploaded to{' '}
                  {collectionHref && row.collectionId !== undefined ? (
                    <Link
                      href={collectionHref(row.collectionId)}
                      className='t12-medium text-(--content-primary-default)'
                    >
                      {target}
                    </Link>
                  ) : (
                    <span className='t12-medium text-(--content-primary-default)'>{target}</span>
                  )}
                </span>
              )
            ))}
        </div>
        {cancelled ? (
          <span className='t12-regular shrink-0 text-(--content-neutral-medium)'>Cancel</span>
        ) : canCancel ? (
          <>
            <StatusIcon status={row.status} className='group-hover:hidden' />
            <button
              type='button'
              aria-label={`Cancel ${row.name}`}
              onClick={onCancel}
              className='hidden size-6 shrink-0 cursor-pointer items-center justify-center rounded-(--radius-8) text-(--content-neutral-strong) hover:bg-(--background-neutral-light) group-hover:flex'
            >
              <X size={16} />
            </button>
          </>
        ) : (
          <StatusIcon status={row.status} />
        )}
      </div>
    </div>
  );
}

function StatusIcon({ status, className = '' }: { status: UploadFileStatus; className?: string }) {
  if (isActive(status)) {
    return (
      <LoaderCircle
        size={16}
        aria-label='Uploading'
        className={`shrink-0 animate-spin text-(--content-neutral-medium) ${className}`}
      />
    );
  }
  if (status === 'success') {
    return (
      <CircleCheck
        size={16}
        aria-label='Uploaded'
        className={`shrink-0 text-(--content-success-default) ${className}`}
      />
    );
  }
  if (status === 'error') {
    return (
      <Info
        size={16}
        aria-label='Failed'
        className={`shrink-0 text-(--content-danger-default) ${className}`}
      />
    );
  }
  return null;
}

function RowPicture({ row }: { row: SummaryRow }) {
  const image =
    row.folderCount === undefined && row.file?.type.startsWith('image/') ? row.file : null;
  const [preview, setPreview] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  if (row.folderCount !== undefined || !image || broken) {
    return (
      <Image
        src={
          row.folderCount !== undefined ? '/images/upload/folder.svg' : '/images/upload/file.svg'
        }
        alt=''
        width={60}
        height={60}
        className='size-15 shrink-0 object-contain'
      />
    );
  }

  return (
    <div className='flex size-15 shrink-0 p-1'>
      <div className='relative size-13 overflow-hidden rounded-xl border border-(--border-neutral-medium) bg-(--background-common-canvas)'>
        {preview && (
          <Image
            src={preview}
            alt=''
            fill
            unoptimized
            className='object-contain'
            onError={() => setBroken(true)}
          />
        )}
      </div>
    </div>
  );
}
