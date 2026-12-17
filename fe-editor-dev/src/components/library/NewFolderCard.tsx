'use client';

import { useState } from 'react';
import CardRenameField from '@/components/library/CardRenameField';
import FolderArtwork from '@/components/library/FolderArtwork';

interface NewFolderCardProps {
  /** Resolves false when the folder was not created, so the field opens again. */
  onCreate: (name: string) => unknown;
  onCancel: () => void;
  isCreating?: boolean;
  defaultName?: string;
  maxLength?: number;
}

export default function NewFolderCard({
  onCreate,
  onCancel,
  isCreating,
  defaultName = 'Untitled library',
  maxLength,
}: NewFolderCardProps) {
  // The folder is opened once it exists, so the card stays, locked, until the page changes.
  const [isSaving, setIsSaving] = useState(false);

  const create = async (name: string) => {
    setIsSaving(true);
    if ((await onCreate(name)) === false) setIsSaving(false);
  };

  return (
    <div className='flex flex-col gap-3 rounded-3xl bg-(--background-neutral-light) p-3'>
      {/* Same frame as the folder cards it sits among. */}
      <div className='relative aspect-202/179 w-full'>
        <FolderArtwork previews={[]} />
      </div>

      <CardRenameField
        initialName={defaultName}
        maxLength={maxLength}
        allowUnchanged
        onSave={create}
        isSaving={isSaving || isCreating}
        onCancel={onCancel}
      />

      {isCreating && (
        <span className='sr-only' role='status'>
          Creating folder
        </span>
      )}
    </div>
  );
}
