'use client';

import type React from 'react';
import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Button as RACButton, Dialog } from 'react-aria-components';
import Popover, { PopoverTrigger } from '@/components/system/Popover/Popover';
import PagesOnboardingPanel from '@/components/artwork/editor/onboarding/PagesOnboardingPanel';
import { useArtworkPageOperations } from '@/hooks/artwork/editor/useArtworkPageOperations';
import { useArtworkPagesOnboarding } from '@/hooks/artwork/editor/useArtworkPagesOnboarding';
import { usePageCount } from '@/stores/artworkEditorStore';
import ArtworkPagesDropdownPanel from './ArtworkPagesDropdownPanel';

interface ArtworkPagesMenuProps {
  /** Saved artwork id — page operations need it (null for a not-yet-created artwork). */
  artworkId: number | null;
  /** Persists unsaved pages without leaving the editor (duplicate-after-save flow). */
  saveSilently: () => Promise<void>;
}

/** Header "Pages N" trigger + dropdown. Figma: 9547:228260 / 9547:228277 / 9547:228325.
 *  First open of the dropdown shows the Pages onboarding panel (Figma
 *  9924:22760) — see `useArtworkPagesOnboarding`. */
export default function ArtworkPagesMenu({
  artworkId,
  saveSilently,
}: ArtworkPagesMenuProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  // Count only: canvas edits never re-render the trigger.
  const pageCount = usePageCount();
  const operations = useArtworkPageOperations(artworkId);
  const { showOnboarding, gotIt, hideForSession } = useArtworkPagesOnboarding(isOpen);

  const handleOpenChange = (next: boolean) => {
    // Onboarding must keep the dropdown open through outside interaction —
    // never let a close request through while it's displayed.
    if (showOnboarding && !next) return;
    setIsOpen(next);
  };

  return (
    <>
      <PopoverTrigger isOpen={isOpen} onOpenChange={handleOpenChange}>
        <RACButton
          aria-expanded={isOpen}
          aria-haspopup='dialog'
          isDisabled={!operations.isAvailable}
          className='pointer-events-auto flex cursor-pointer items-center gap-2 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-3 transition-colors hover:bg-(--background-neutral-light) disabled:cursor-not-allowed disabled:opacity-50'
        >
          <Copy size={16} className='text-(--content-neutral-medium)' aria-hidden='true' />
          <span className='text-(--content-neutral-strong) t12-medium'>
            Pages {Math.max(pageCount, 1)}
          </span>
        </RACButton>
        <Popover
          placement='bottom end'
          offset={8}
          isNonModal={showOnboarding}
          className='w-59 rounded-2xl! border-0! bg-transparent! p-0! shadow-none!'
        >
          <Dialog aria-label='Pages' className='outline-none'>
            <ArtworkPagesDropdownPanel
              operations={operations}
              saveSilently={saveSilently}
              onRequestClose={() => handleOpenChange(false)}
            />
          </Dialog>
        </Popover>
      </PopoverTrigger>
      {showOnboarding && (
        <PagesOnboardingPanel onGotIt={gotIt} onDismissForSession={hideForSession} />
      )}
    </>
  );
}
