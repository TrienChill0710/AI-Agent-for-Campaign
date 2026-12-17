'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import { useMockupEditorStore } from '@/stores/mockup';

export const useMockupImageToolbar = () => {
  const handleDelete = useCallback(() => {
    // Mockup image usually isn't deleted, but we can reset it or hide it
    // For now, let's keep it simple
    console.log('Delete mockup image');
  }, []);

  const handleCopy = useCallback(() => {
    // TODO: implement mockup image copy if needed
    console.log('Copy mockup image');
  }, []);

  const handlePaste = useCallback(() => {
    // TODO: implement mockup image paste if needed
    console.log('Paste mockup image');
  }, []);

  const handleDuplicate = useCallback(() => {
    // TODO: implement mockup image duplicate if needed
    console.log('Duplicate mockup image');
  }, []);

  const handleReplaceImage = useCallback((url: string) => {
    useMockupEditorStore.setState({
      currentMockupImageUrl: url,
      replacedMockupImage: url,
    });
  }, []);

  const handleBringToFront = useCallback(() => {
    // Mockup image is usually at the bottom of print areas
    console.log('Bring mockup image to front');
  }, []);

  const handleBringForward = useCallback(() => {
    console.log('Bring mockup image forward');
  }, []);

  const handleSendBackward = useCallback(() => {
    console.log('Send mockup image backward');
  }, []);

  const handleSendToBack = useCallback(() => {
    console.log('Send mockup image to back');
  }, []);

  const handleToggleVisibility = useCallback(() => {
    // Mockup image visibility is not currently in the transform, but we could add it
    console.log('Toggle mockup image visibility');
  }, []);

  const handleToggleLock = useCallback(() => {
    // Mockup image lock is not currently in the transform, but we could add it
    console.log('Toggle mockup image lock');
  }, []);

  const handleReleaseMask = useCallback(() => {
    useMockupEditorStore.setState((s) => ({
      mockupImageTransform: {
        ...s.mockupImageTransform,
        masks: [],
      },
      previewMask: null,
    }));
    toast.success('Mask released');
  }, []);

  return {
    handleDelete,
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleReplaceImage,
    handleBringToFront,
    handleBringForward,
    handleSendBackward,
    handleSendToBack,
    handleToggleVisibility,
    handleToggleLock,
    handleReleaseMask,
  };
};
