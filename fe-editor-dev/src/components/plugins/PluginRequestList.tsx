'use client';

import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import EmptyState from '@/components/common/EmptyState';
import PluginRequestStatusBadge from '@/components/plugins/PluginRequestStatusBadge';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import { usePluginRequests } from '@/hooks/plugins/usePluginRequests';
import { PLUGIN_REQUEST_USE_LABELS, type PluginRequest } from '@/types/plugin-request.types';
import { formatDate } from '@/utils/assetDate.util';

interface PluginRequestListProps {
  onSelect: (request: PluginRequest) => void;
}

/** The shop's plugin requests, newest first. */
export default function PluginRequestList({ onSelect }: PluginRequestListProps) {
  const { data: requests, isPending, isError, isShopUnknown, refetch } = usePluginRequests();

  if (isShopUnknown) {
    return (
      <div className='py-12 text-center' role='alert'>
        <Text size='16' weight='medium'>
          We could not tell which shop you are signed in to. Reload the page to try again.
        </Text>
      </div>
    );
  }

  if (isError) {
    return (
      <div className='flex flex-col items-center gap-4 py-12' role='alert'>
        <Text size='16' weight='medium'>
          Could not load your requests.
        </Text>
        <Button variant='outline' color='neutral' size='medium' onPress={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }
  if (isPending) {
    return (
      <div role='status' className='py-12 text-center'>
        <Text color='muted'>Loading requests…</Text>
      </div>
    );
  }
  if (requests.length === 0) return <EmptyState icon={FolderEmpty} label='No requests yet' />;

  return (
    <ul className='flex flex-col gap-3'>
      {requests.map((request) => (
        <li key={request.id}>
          <button
            type='button'
            onClick={() => onSelect(request)}
            className='flex w-full cursor-pointer items-center gap-4 rounded-(--radius-16) border border-(--border-neutral-light) bg-(--background-common-surface) p-4 text-left transition-colors hover:bg-(--background-neutral-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
          >
            <span className='flex min-w-0 flex-1 flex-col gap-1'>
              <Text as='span' size='16' weight='semibold' className='truncate'>
                {request.name}
              </Text>
              <Text as='span' size='12' color='muted'>
                {`${PLUGIN_REQUEST_USE_LABELS[request.usedFor]} · Sent ${formatDate(request.createdAt)}`}
              </Text>
            </span>
            <PluginRequestStatusBadge status={request.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}
