'use client';

import type React from 'react';
import { useState, useMemo, useRef } from 'react';
import { ImagePlay, Replace, Copy, EllipsisVertical, Eclipse } from 'lucide-react';
import { ACCEPTED_IMAGE_INPUT } from '@/constants/format.constant';
import {
  useArtworkImageUpload,
  preloadImage,
  validateArtworkFiles,
} from '@/hooks/editor/useArtworkImageUpload';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import type { LeftPanelTab } from '@/stores/mockup/types';
import PersepectiveIcon from '@/assets/icons/persepective.svg';
import SkewIcon from '@/assets/icons/skew.svg';
import WarpIcon from '@/assets/icons/warp.svg';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { usePrintAreaToolbar } from '@/hooks/editor/usePrintAreaToolbar';
import { ContextMenu } from './toolbar';

interface PrintAreaToolbarProps {
  onAddMask?: () => void;
  onPerspective?: () => void;
  onSkew?: () => void;
  onWarp?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onDuplicate?: () => void;
  onBringToFront?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onSendToBack?: () => void;
  onToggleVisibility?: () => void;
  onToggleLock?: () => void;
  onDelete?: () => void;
  onFitToScreen?: () => void;
}

export const PrintAreaToolbar: React.FC<PrintAreaToolbarProps> = ({
  onAddMask: _onAddMask,
  onPerspective,
  onSkew,
  onWarp,
  onCopy,
  onPaste,
  onDuplicate,
  onBringToFront,
  onBringForward,
  onSendBackward,
  onSendToBack,
  onToggleVisibility,
  onToggleLock,
  onDelete,
  onFitToScreen,
}) => {
  const { handleTestImage, handleReleaseMask } = usePrintAreaToolbar();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const { isUploading, uploadArtworkFiles, runQualityCheck } = useArtworkImageUpload();
  const setLeftPanelTab = (tab: LeftPanelTab) =>
    useMockupEditorStore.setState({ activeLeftPanelTab: tab });
  const [showContextMenu, setShowContextMenu] = useState(false);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const selectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const printAreas = usePrintAreas();
  const clipboard = useMockupEditorStore((s) => s.clipboard);

  const hasDesignImage = useMemo(() => {
    if (!selectedPrintAreaId) return false;
    const selectedPrintArea = printAreas.find((pa) => pa.id === selectedPrintAreaId);
    return !!selectedPrintArea?.designImage;
  }, [selectedPrintAreaId, printAreas]);

  const hasMask = useMemo(() => {
    if (!selectedPrintAreaId) return false;
    const selectedPrintArea = printAreas.find((pa) => pa.id === selectedPrintAreaId);
    return (selectedPrintArea?.masks?.length ?? 0) > 0;
  }, [selectedPrintAreaId, printAreas]);

  // Compute disabled states for layer ordering
  const { isTopLayer, isBottomLayer, isVisible, isLocked } = useMemo(() => {
    if (!selectedPrintAreaId)
      return {
        isTopLayer: false,
        isBottomLayer: false,
        isVisible: true,
        isLocked: false,
      };
    const idx = printAreas.findIndex((pa) => pa.id === selectedPrintAreaId);
    const pa = printAreas[idx];
    return {
      isTopLayer: idx === printAreas.length - 1,
      isBottomLayer: idx === 0,
      isVisible: pa?.visible !== false,
      isLocked: pa?.locked === true,
    };
  }, [selectedPrintAreaId, printAreas]);

  const closeAll = () => {
    setShowContextMenu(false);
  };

  // D6: transform (Skew/Perspective/Warp) applies to a single selected PA only.
  const isMultiSelect = selectedPrintAreaIds.length > 1;

  const handleTestImageClick = () => {
    closeAll();
    if (!isUploading) {
      imageInputRef.current?.click();
    }
  };

  const handleImageInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const validFiles = await validateArtworkFiles(files);
    if (validFiles.length === 0) return;

    const selectedId = useMockupEditorStore.getState().selectedNodeId;
    if (!selectedId) return;

    useMockupEditorStore
      .getState()
      .setPrintAreas((prev) =>
        prev.map((pa) => (pa.id === selectedId ? { ...pa, designImageUploading: true } : pa)),
      );

    const images = await uploadArtworkFiles(validFiles);
    if (images.length === 0) {
      useMockupEditorStore
        .getState()
        .setPrintAreas((prev) =>
          prev.map((pa) => (pa.id === selectedId ? { ...pa, designImageUploading: false } : pa)),
        );
      return;
    }

    await preloadImage(images[0].preview);
    await runQualityCheck(images[0]);
    handleTestImage(images);
  };

  const handleSkewClick = () => {
    closeAll();
    onSkew?.();
  };

  const handlePerspectiveClick = () => {
    closeAll();
    onPerspective?.();
  };

  const handleWarpClick = () => {
    closeAll();
    onWarp?.();
  };

  const handleAddMaskClick = () => {
    closeAll();
    setLeftPanelTab('mask');
  };

  const handleReleaseMaskClick = () => {
    closeAll();
    handleReleaseMask();
  };

  const handleMoreClick = () => {
    setShowContextMenu(!showContextMenu);
  };

  return (
    <div>
      <div className='bg-(--background-common-surface) rounded-2xl h-12 px-2 flex gap-2 items-center shadow-(--shadow-toolbar-floating)'>
        {/* Left: action buttons */}
        <div className='flex gap-1 items-center'>
          <ToolbarButton
            icon={hasDesignImage ? Replace : ImagePlay}
            label={hasDesignImage ? 'Replace image' : 'Test with artwork'}
            onClick={handleTestImageClick}
          />
          <ToolbarButton
            icon={SkewIcon}
            label='Skew'
            onClick={handleSkewClick}
            disabled={isMultiSelect}
          />
          <ToolbarButton
            icon={PersepectiveIcon}
            label='Perspective'
            onClick={handlePerspectiveClick}
            disabled={isMultiSelect}
          />
          <ToolbarButton
            icon={WarpIcon}
            label='Warp'
            onClick={handleWarpClick}
            disabled={isMultiSelect}
          />
          {hasMask ? (
            <ToolbarButton icon={Eclipse} label='Release mask' onClick={handleReleaseMaskClick} />
          ) : (
            <ToolbarButton icon={Eclipse} label='Add mask' onClick={handleAddMaskClick} />
          )}
        </div>

        <div className='w-px h-6 bg-(--border-neutral-light) shrink-0' />

        <div className='flex gap-1 items-center'>
          <ToolbarButton
            icon={Copy}
            onClick={() => {
              closeAll();
              onDuplicate?.();
            }}
            ariaLabel='Duplicate'
          />
          <div className='relative'>
            <ToolbarButton
              icon={EllipsisVertical}
              onClick={handleMoreClick}
              ariaLabel='More actions'
            />
            <ContextMenu
              isOpen={showContextMenu}
              onClose={() => setShowContextMenu(false)}
              onCopy={onCopy}
              onPaste={onPaste}
              onDuplicate={onDuplicate}
              onBringToFront={onBringToFront}
              onBringForward={onBringForward}
              onSendBackward={onSendBackward}
              onSendToBack={onSendToBack}
              onToggleVisibility={onToggleVisibility}
              onToggleLock={onToggleLock}
              onDelete={onDelete}
              onFitToScreen={onFitToScreen}
              isClipboardEmpty={!clipboard}
              isTopLayer={isTopLayer}
              isBottomLayer={isBottomLayer}
              isVisible={isVisible}
              isLocked={isLocked}
            />
          </div>
        </div>
      </div>

      <input
        ref={imageInputRef}
        type='file'
        accept={ACCEPTED_IMAGE_INPUT}
        onChange={handleImageInputChange}
        disabled={isUploading}
        className='hidden'
      />
    </div>
  );
};
