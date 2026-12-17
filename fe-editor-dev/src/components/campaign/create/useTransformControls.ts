'use client';

import {
  normalizeArtworkRotation,
  resizeArtworkTransform,
} from '@makeit-pod/core/placement/artworkPlacement';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import { computeRotateTo } from '@makeit-pod/core/shared/geometry/transformUtils';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';

interface UseTransformControlsArgs {
  transform: CampaignArtworkTransform | null;
  lockAspectRatio: boolean;
  onLockAspectRatioChange: (locked: boolean) => void;
  onChange: (next: CampaignArtworkTransform) => void;
}

export function useTransformControls({
  transform,
  lockAspectRatio,
  onLockAspectRatioChange,
  onChange,
}: UseTransformControlsArgs) {
  const width = Math.round(transform?.width ?? 0);
  const height = Math.round(transform?.height ?? 0);
  const rotation = normalizeRotationDeg(transform?.rotation ?? 0);
  const flipX = (transform?.scaleX ?? 1) < 0;
  const flipY = (transform?.scaleY ?? 1) < 0;

  const handleWidthChange = (value: number) => {
    if (!transform) return;
    const ratio = transform.height > 0 ? transform.width / transform.height : 1;
    const nextHeight = lockAspectRatio ? value / ratio : transform.height;
    onChange(resizeArtworkTransform(transform, value, nextHeight));
  };

  const handleHeightChange = (value: number) => {
    if (!transform) return;
    const ratio = transform.height > 0 ? transform.width / transform.height : 1;
    const nextWidth = lockAspectRatio ? value * ratio : transform.width;
    onChange(resizeArtworkTransform(transform, nextWidth, value));
  };

  const rotateTo = (target: number) => {
    if (!transform) return;
    const rotated = {
      ...transform,
      ...computeRotateTo(
        transform.rotation,
        target,
        1,
        1,
        transform.width,
        transform.height,
        transform.x,
        transform.y,
      ),
    };
    rotated.rotation = normalizeArtworkRotation(rotated.rotation);
    onChange(rotated);
  };

  const setRotation = (value: number) => rotateTo(normalizeArtworkRotation(value));

  const rotate90 = () => rotateTo(normalizeArtworkRotation((transform?.rotation ?? 0) + 90));

  const toggleLock = () => onLockAspectRatioChange(!lockAspectRatio);

  const toggleFlipX = () => {
    if (!transform) return;
    onChange({ ...transform, scaleX: transform.scaleX < 0 ? 1 : -1 });
  };

  const toggleFlipY = () => {
    if (!transform) return;
    onChange({ ...transform, scaleY: transform.scaleY < 0 ? 1 : -1 });
  };

  return {
    width,
    height,
    rotation,
    lockAspectRatio,
    flipX,
    flipY,
    setRotation,
    handleWidthChange,
    handleHeightChange,
    toggleLock,
    rotate90,
    toggleFlipX,
    toggleFlipY,
  };
}

export type TransformControls = ReturnType<typeof useTransformControls>;
