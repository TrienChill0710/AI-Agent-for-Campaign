'use client';

import type React from 'react';
import { useMemo, useState } from 'react';
import UploadPatternModal from '@/components/artwork/editor/modals/UploadPatternModal';
import {
  PanelBackHeader,
  PanelTabsHeader,
} from '@/components/artwork/editor/panels/shared/PanelTabsHeader';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import toast from '@/components/system/Toast/Toast';
import { useArtworkPatternAssets } from '@/hooks/artwork/editor/useArtworkPatternAssets';
import { useRecentPatterns } from '@/hooks/artwork/editor/useRecentPatterns';
import { useDeleteModal } from '@/hooks/useModal.hook';
import {
  imagePatternChoice,
  patternChoiceKey,
  type PatternChoice,
} from '@/lib/artwork/patternChoice';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { PatternTile, PatternTileGrid } from './PatternTile';
import TextPatternLibrariesTab from './TextPatternLibrariesTab';
import TextPatternPatternsTab, { type PatternViewAll } from './TextPatternPatternsTab';

type PickerTab = 'patterns' | 'libraries';

const TABS: Array<{ id: PickerTab; label: string }> = [
  { id: 'patterns', label: 'Patterns' },
  { id: 'libraries', label: 'Libraries' },
];

export interface TextPatternPickerPanelProps {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  selectedKey: string | null;
  onSelect: (choice: PatternChoice) => void;
}

export default function TextPatternPickerPanel({
  isOpen,
  triggerRef,
  onClose,
  selectedKey,
  onSelect,
}: TextPatternPickerPanelProps): React.ReactElement {
  const [tab, setTab] = useState<PickerTab>('patterns');
  const [viewAll, setViewAll] = useState<PatternViewAll | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { canUpload, isLoaded, patterns, uploadPattern, deletePattern } = useArtworkPatternAssets();
  const { patterns: recent, push: pushRecent, removeSrc: removeRecent } = useRecentPatterns();
  const {
    handleOpen: openDeleteModal,
    handleClose: closeDeleteModal,
    setLoading: setDeleteModalLoading,
  } = useDeleteModal();

  const uploaded = useMemo(
    () => patterns.map((pattern) => imagePatternChoice(pattern.url, pattern.name, pattern.id)),
    [patterns],
  );

  const select = (choice: PatternChoice) => {
    onSelect(choice);
    pushRecent(choice);
  };

  const close = () => {
    setViewAll(null);
    onClose();
  };

  const requestUpload = () => {
    if (!canUpload) {
      toast.danger('Save the artwork before uploading a pattern.');
      return;
    }
    setIsUploadOpen(true);
  };

  const requestDelete = (choice: PatternChoice) => {
    if (choice.style !== 'custom' || choice.imageAssetId === null) return;
    const { imageAssetId, imageSrc } = choice;
    openDeleteModal({
      title: 'Delete this pattern?',
      content:
        'Once deleted, this pattern will be permanently removed. This action cannot be undone.',
      handleDelete: async () => {
        setDeleteModalLoading(true);
        const deleted = await deletePattern(imageAssetId).then(
          () => true,
          () => false,
        );
        setDeleteModalLoading(false);
        if (!deleted) return;
        closeDeleteModal();
        removeRecent(imageSrc);
        useArtworkEditorStore.getState().clearPatternImage(imageSrc);
      },
    });
  };

  const viewAllItems = viewAll === 'uploaded' ? uploaded : recent;

  return (
    <>
      <PanelPopover
        isOpen={isOpen}
        triggerRef={triggerRef}
        onClose={close}
        offsetFromTrigger={0}
        alignToPanelTop
      >
        <section
          aria-label='Choose pattern'
          style={{ height: 'calc(100vh - 98px)' }}
          className='flex w-65 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface)'
        >
          {viewAll ? (
            <>
              <PanelBackHeader
                title={viewAll === 'uploaded' ? 'Uploaded patterns' : 'Recently used'}
                onBack={() => setViewAll(null)}
                onClose={close}
                closeLabel='Close pattern picker'
              />
              <div className='min-h-0 flex-1 overflow-y-auto'>
                <PatternTileGrid className='px-4 py-5'>
                  {viewAllItems.map((choice) => (
                    <PatternTile
                      key={patternChoiceKey(choice)}
                      choice={choice}
                      selected={patternChoiceKey(choice) === selectedKey}
                      onSelect={select}
                      onDelete={viewAll === 'uploaded' ? () => requestDelete(choice) : undefined}
                    />
                  ))}
                </PatternTileGrid>
              </div>
            </>
          ) : (
            <>
              <PanelTabsHeader
                tabs={TABS}
                value={tab}
                onChange={setTab}
                onClose={close}
                ariaLabel='Pattern source'
                closeLabel='Close pattern picker'
              />
              {tab === 'patterns' ? (
                <TextPatternPatternsTab
                  uploaded={uploaded}
                  isUploadedLoading={canUpload && !isLoaded && uploaded.length === 0}
                  recent={recent}
                  selectedKey={selectedKey}
                  onSelect={select}
                  onDeleteUploaded={requestDelete}
                  onViewAll={setViewAll}
                  onUpload={requestUpload}
                />
              ) : (
                <TextPatternLibrariesTab selectedKey={selectedKey} onSelect={select} />
              )}
            </>
          )}
        </section>
      </PanelPopover>
      <UploadPatternModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={async (file) => {
          const pattern = await uploadPattern(file);
          select(imagePatternChoice(pattern.url, pattern.name, pattern.id));
        }}
      />
    </>
  );
}
