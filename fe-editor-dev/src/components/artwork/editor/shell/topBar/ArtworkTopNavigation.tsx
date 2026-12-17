'use client';

import type React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Scaling } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import SetupArtworkDialog from '@/components/artwork/listing/SetupArtworkDialog';
import EditableCanvasTitle from '@/components/editor/EditableCanvasTitle';
import EditorCanvasHeader from '@/components/editor/EditorCanvasHeader';
import Button from '@/components/system/Button/Button';
import { SETUP_OPTIONS } from '@/constants/artwork.constants';
import { routesConstant } from '@/constants/router.constant';
import { useArtworkSetupForm } from '@/hooks/artwork/editor/useArtworkSetupForm';
import ArtworkPagesMenu from '@/components/artwork/editor/shell/topBar/pages/ArtworkPagesMenu';
import { useActivePageSize } from '@/stores/artworkEditorStore';
interface ArtworkTopNavigationProps {
  name: string;
  onNameChange: (name: string) => void;
  onSave: () => void;
  artworkWidth: number;
  artworkHeight: number;
  isSaving?: boolean;
  isSaveDisabled?: boolean;
  /** Called after the user confirms a new canvas size in the Setup dialog. */
  artworkDpi: number;
  onDpiChange: (dpi: number) => void;
  onResize?: (width: number, height: number) => void;
  /** Saved artwork id (null before the first create) — enables page operations. */
  artworkId: number | null;
  /** Saves unsaved pages without leaving the editor (duplicate-after-save). */
  saveSilently: () => Promise<void>;
}

function ArtworkTopNavigation({
  name,
  onNameChange,
  onSave,
  artworkWidth,
  artworkHeight,
  artworkDpi,
  onDpiChange,
  isSaving = false,
  isSaveDisabled = false,
  onResize,
  artworkId,
  saveSilently,
}: ArtworkTopNavigationProps): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const folderId = searchParams.get('folderId');

  // Header display always reflects the active page's own size (per-page
  // sizing: its first board) — falls back to the width/height props.
  const activePageSize = useActivePageSize();
  const displayWidth = activePageSize?.width ?? artworkWidth;
  const displayHeight = activePageSize?.height ?? artworkHeight;

  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const setupForm = useArtworkSetupForm({
    setupOptions: SETUP_OPTIONS,
    initialWidthPx: artworkWidth,
    initialHeightPx: artworkHeight,
    initialResolution: artworkDpi,
  });
  const resetSetupForm = setupForm.reset;

  useEffect(() => {
    resetSetupForm({
      widthPx: artworkWidth,
      heightPx: artworkHeight,
      resolution: artworkDpi,
      unit: 'px',
      locked: false,
    });
  }, [artworkDpi, artworkHeight, artworkWidth, resetSetupForm]);

  const handleBack = () => {
    if (folderId) {
      router.push(routesConstant.artworkFolder(folderId));
    } else {
      router.push(routesConstant.artwork);
    }
  };

  return (
    <EditorCanvasHeader floating>
      <EditableCanvasTitle
        name={name}
        onNameChange={onNameChange}
        onLogoClick={handleBack}
        logoAriaLabel='Back to artwork list'
      />

      <div className='flex flex-1 justify-end gap-2'>
        <ArtworkPagesMenu artworkId={artworkId} saveSilently={saveSilently} />

        <div className='pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-2'>
          <button
            type='button'
            className='flex cursor-pointer items-center gap-2 rounded-xl border-none bg-transparent px-2 py-1'
            onClick={() => setIsSetupOpen(true)}
          >
            <Scaling size={16} className='text-(--content-neutral-medium)' />
            <span className='text-xs font-medium text-(--content-neutral-strong)'>
              {displayWidth} x {displayHeight} (px)
            </span>
          </button>
        </div>
        <div className='pointer-events-auto'>
          <Button
            variant='fill'
            color='primary'
            size='medium'
            onPress={onSave}
            isDisabled={isSaving || isSaveDisabled}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      <SetupArtworkDialog
        isOpen={isSetupOpen}
        setupOptions={SETUP_OPTIONS}
        selectedOptionId={setupForm.selectedOptionId}
        widthValue={setupForm.widthInput}
        heightValue={setupForm.heightInput}
        resolution={setupForm.resolutionInput}
        unit={setupForm.unit}
        isAspectRatioLocked={setupForm.isAspectRatioLocked}
        dimensionError={setupForm.dimensionError}
        resolutionError={setupForm.resolutionError}
        isSubmitDisabled={!setupForm.canSubmit}
        submitLabel='Apply'
        onOpenChange={setIsSetupOpen}
        onOptionChange={setupForm.selectOption}
        onWidthChange={setupForm.setWidthValue}
        onHeightChange={setupForm.setHeightValue}
        onResolutionChange={setupForm.setResolutionValue}
        onUnitChange={setupForm.setUnitValue}
        onAspectRatioLockedChange={setupForm.setAspectRatioLockedValue}
        onSubmit={() => {
          if (setupForm.widthPx !== null && setupForm.heightPx !== null) {
            onResize?.(setupForm.widthPx, setupForm.heightPx);
          }
          if (setupForm.resolutionValue !== null) onDpiChange(setupForm.resolutionValue);
          setIsSetupOpen(false);
        }}
      />
    </EditorCanvasHeader>
  );
}

// The editor view re-renders on every layer edit; this part does not depend on the layers.
export default memo(ArtworkTopNavigation);
