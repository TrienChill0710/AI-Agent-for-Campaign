'use client';

import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { AssetToolbarButton } from '@/components/assets/AssetPageFrame';
import SyncModal from '@/components/library/SyncModal';
import toast from '@/components/system/Toast/Toast';
import { useSyncCandidates } from '@/hooks/useSyncCandidates.hook';

interface AssetSyncButtonProps {
  libraryId: number | string;
  noun: string;
  isDisabled?: boolean;
}

// Hidden until the server has Sync data for Assets.
const SYNC_AVAILABLE = false;

export default function AssetSyncButton(props: AssetSyncButtonProps) {
  return SYNC_AVAILABLE ? <SyncButton {...props} /> : null;
}

function SyncButton({ libraryId, noun, isDisabled }: AssetSyncButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const candidates = useSyncCandidates(libraryId);

  return (
    <>
      <AssetToolbarButton
        iconElement={<RefreshCw size={16} />}
        onPress={() => setIsOpen(true)}
        isDisabled={isDisabled}
      >
        Sync
      </AssetToolbarButton>
      <SyncModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        groups={candidates.groups}
        onSync={() => {
          setIsOpen(false);
          toast.success('Sync successful', `Your ${noun}s has been synced.`);
        }}
      />
    </>
  );
}
