'use client';

import { useRouter } from 'next/navigation';
import EditableCanvasTitle from '@/components/editor/EditableCanvasTitle';
import EditorCanvasHeader from '@/components/editor/EditorCanvasHeader';
import Button from '@/components/system/Button/Button';
import { useSaveMockup } from '@/hooks/mockup/useSaveMockup';
import { useMockupWorkspaceStore } from '@/stores/mockup';
import type { useMockupUnsavedChanges } from '@/hooks/editor/useMockupUnsavedChanges';

interface EditorHeaderProps {
  unsavedChanges: ReturnType<typeof useMockupUnsavedChanges>;
  mockupId?: string;
}

export default function EditorHeader({ unsavedChanges, mockupId }: EditorHeaderProps) {
  const router = useRouter();
  const activeMockupId = useMockupWorkspaceStore((s) => s.activeMockupId);
  const selectedMockups = useMockupWorkspaceStore((s) => s.selectedMockups);
  const renameMockup = useMockupWorkspaceStore((s) => s.renameMockup);

  const activeMockup = selectedMockups.find((m) => m.id === activeMockupId);
  const currentName = activeMockup?.name ?? 'Untitled';

  const { hasUnsavedChanges, clearUnsavedChanges, confirmLeave } = unsavedChanges;
  const { isSaveDisabled, isSaving, handleSave } = useSaveMockup(clearUnsavedChanges, mockupId);

  const handleRename = (name: string) => {
    if (activeMockupId) {
      renameMockup(activeMockupId, name);
    }
  };

  const handleLogoClick = () => {
    if (hasUnsavedChanges) {
      confirmLeave({
        onConfirm: () => router.push('/mockup'),
      });
    } else {
      router.push('/mockup');
    }
  };

  return (
    <EditorCanvasHeader>
      <EditableCanvasTitle
        name={currentName}
        logoAriaLabel='Back to mockup list'
        onLogoClick={handleLogoClick}
        onNameChange={handleRename}
        isEditable={Boolean(activeMockup)}
      />

      <div
        className='flex-1 flex justify-end'
        title={isSaveDisabled ? 'Add at least one print area to save' : ''}
      >
        <Button
          variant='fill'
          color='primary'
          size='medium'
          onPress={handleSave}
          isDisabled={isSaveDisabled || isSaving}
        >
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </EditorCanvasHeader>
  );
}
