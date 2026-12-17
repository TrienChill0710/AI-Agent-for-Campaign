'use client';

import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import UploadPatternModal from '@/components/artwork/editor/modals/UploadPatternModal';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import toast from '@/components/system/Toast/Toast';
import { useArtworkPatternAssets } from '@/hooks/artwork/editor/useArtworkPatternAssets';
import { QrIconKind } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { QrIcon } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import {
  fromLibraryChoice,
  fromPattern,
  type QrcodeIconChoice,
  qrIconChoiceKey,
  toQrIcon,
} from './qrcodeIconChoice';
import { TilePickerHeader } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerParts';
import QrcodeIconPickerLibraryView from './QrcodeIconPickerLibraryView';
import QrcodeIconTileGrid from './QrcodeIconTileGrid';
import QrcodeIconPickerRootView, { type QrcodeIconDrillIn } from './QrcodeIconPickerRootView';
import { useQrcodeIconLibraryPreview } from './useQrcodeIconLibraryPreview';
import { useRecentQrcodeIcons } from './useRecentQrcodeIcons';

type PickerView = 'root' | QrcodeIconDrillIn;

const DRILL_IN_TITLES: Record<'uploaded' | 'recent', string> = {
  uploaded: 'Uploaded icon',
  recent: 'Recently used',
};

/**
 * "Choose icon" popover docked left of the property panel. Uploaded icons are the artwork's
 * pattern library (shared with the text and crossword pattern pickers), "All icons" are the
 * shop's vector libraries, and recently used icons are remembered per browser.
 */
export default function QrcodeIconPicker({
  isOpen,
  triggerRef,
  icon,
  onChange,
  onClose,
  onUploaded,
}: {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  icon: QrIcon | null;
  onChange: (icon: QrIcon) => void;
  onClose: () => void;
  /** After a new upload became the icon (the picker has closed). */
  onUploaded?: () => void;
}): React.ReactElement {
  const [view, setView] = useState<PickerView>('root');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { canUpload, isLoaded, patterns, uploadPattern } = useArtworkPatternAssets();
  const { recent, push } = useRecentQrcodeIcons();
  const libraryPreview = useQrcodeIconLibraryPreview(isOpen);

  useEffect(() => {
    if (!isOpen) setView('root');
  }, [isOpen]);

  const uploaded = useMemo(() => patterns.map(fromPattern), [patterns]);
  // A recent upload whose pattern was deleted would draw nothing: drop it once the list loaded.
  const liveRecent = useMemo(() => {
    if (!isLoaded) return recent;
    const ids = new Set(patterns.map((pattern) => pattern.id));
    return recent.filter(
      (choice) => choice.kind !== QrIconKind.UPLOAD || ids.has(choice.artworkAssetId),
    );
  }, [isLoaded, patterns, recent]);
  const selectedKey = qrIconChoiceKey(icon);

  /** False (icon unchanged, picker kept open) when the image could not be read. */
  const choose = async (choice: QrcodeIconChoice): Promise<boolean> => {
    let next: QrIcon;
    try {
      next = await toQrIcon(choice, icon);
    } catch {
      toast.danger('Could not load this icon', 'Check the image and try again.');
      return false;
    }
    onChange(next);
    push(choice);
    onClose();
    return true;
  };

  const openUpload = () => {
    if (!canUpload) {
      toast.warn('Save the artwork before uploading an icon.');
      return;
    }
    setIsUploadOpen(true);
  };

  const body =
    view === 'all' ? (
      <QrcodeIconPickerLibraryView
        selectedAssetId={icon?.kind === QrIconKind.LIBRARY ? icon.assetId : null}
        onBack={() => setView('root')}
        onChoose={(choice) => void choose(fromLibraryChoice(choice))}
        onClose={onClose}
      />
    ) : view === 'root' ? (
      <QrcodeIconPickerRootView
        uploaded={uploaded}
        recent={liveRecent}
        library={libraryPreview.items}
        isLibraryLoading={libraryPreview.isLoading}
        selectedKey={selectedKey}
        onChoose={(choice) => void choose(choice)}
        onOpen={setView}
        onUpload={openUpload}
        onClose={onClose}
      />
    ) : (
      <>
        <TilePickerHeader
          title={DRILL_IN_TITLES[view]}
          onBack={() => setView('root')}
          onClose={onClose}
        />
        <div className='min-h-0 flex-1 overflow-y-auto px-4 py-4'>
          <QrcodeIconTileGrid
            choices={view === 'uploaded' ? uploaded : liveRecent}
            selectedKey={selectedKey}
            emptyText={view === 'uploaded' ? 'No uploaded icons yet.' : 'No recent icons yet.'}
            onChoose={(choice) => void choose(choice)}
          />
        </div>
      </>
    );

  return (
    <>
      <PanelPopover isOpen={isOpen} triggerRef={triggerRef} onClose={onClose}>
        <div
          className='flex h-201 max-h-screen w-65 flex-col'
          role='dialog'
          aria-label='Choose icon'
        >
          {body}
        </div>
      </PanelPopover>
      <UploadPatternModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={async (file) => {
          const pattern = await uploadPattern(file);
          if (await choose(fromPattern(pattern))) onUploaded?.();
        }}
      />
    </>
  );
}
