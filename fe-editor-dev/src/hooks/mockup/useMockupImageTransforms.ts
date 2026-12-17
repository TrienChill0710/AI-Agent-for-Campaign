'use client';

import { useEffect, useRef } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import {
  computeHorizontalFlip,
  computeVerticalFlip,
  computeRotate90,
} from '@makeit-pod/core/shared/geometry/transformUtils';

/**
 * Handles flip/rotate90 actions for mockup images.
 * Uses shared utilities from @makeit-pod/core/shared/geometry/transformUtils.
 *
 * - flipAction → world-space flip (negate scaleX/Y AND rotation)
 * - rotate90Action → center-based 90° rotation with position adjustment
 */
export const useMockupImageTransforms = () => {
  const flipAction = useMockupEditorStore((s) => s.flipAction);
  const rotate90Action = useMockupEditorStore((s) => s.rotate90Action);
  const selectedLayerType = useMockupEditorStore((s) => s.selectedLayerType);
  const lastFlipTsRef = useRef(0);
  const lastRotate90Ref = useRef(0);

  // ---- flipAction → mockupImageTransform (world-space flip) ----
  useEffect(() => {
    if (!flipAction.type || flipAction.timestamp <= 0) return;
    if (flipAction.timestamp === lastFlipTsRef.current) return;
    lastFlipTsRef.current = flipAction.timestamp;

    if (selectedLayerType !== 'mockup-image') return;

    useMockupEditorStore.setState((s) => {
      const t = s.mockupImageTransform;

      if (flipAction.type === 'horizontal') {
        return {
          mockupImageTransform: {
            ...t,
            ...computeHorizontalFlip(t.rotation, t.scaleX, t.scaleY, t.width, t.height, t.x),
          },
        };
      }

      return {
        mockupImageTransform: {
          ...t,
          ...computeVerticalFlip(t.rotation, t.scaleX, t.scaleY, t.width, t.height, t.y),
        },
      };
    });
  }, [flipAction, selectedLayerType]);

  // ---- rotate90Action → mockupImageTransform (center-based rotation) ----
  useEffect(() => {
    if (rotate90Action <= 0 || rotate90Action === lastRotate90Ref.current) return;
    lastRotate90Ref.current = rotate90Action;

    if (selectedLayerType !== 'mockup-image') return;

    useMockupEditorStore.setState((s) => {
      const t = s.mockupImageTransform;
      const updates = computeRotate90(t.rotation, t.scaleX, t.scaleY, t.width, t.height, t.x, t.y);

      return {
        mockupImageTransform: {
          ...t,
          ...updates,
        },
      };
    });
  }, [rotate90Action, selectedLayerType]);
};
