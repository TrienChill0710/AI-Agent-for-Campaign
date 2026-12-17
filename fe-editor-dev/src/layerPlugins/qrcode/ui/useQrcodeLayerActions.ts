'use client';

import { useMemo } from 'react';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import {
  patchQrcodePersonalize,
  patchQrcodeStyle,
  setQrcodeContent,
  setQrcodeIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/commands';
import type {
  QrcodeStyleKey,
  QrcodeStyles,
  QrIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/types';

/**
 * The selected QR code layer plus edits bound to it, each a pure command through
 * `updateLayer`. The store's debounced auto-commit turns each burst of edits (e.g. a
 * colour drag) into one undo step.
 */
export function useQrcodeLayerActions() {
  const { layoutId, layer, apply } = useSelectedLayerApply('qrcode');

  const actions = useMemo(
    () => ({
      setContent: (content: string) => apply((current) => setQrcodeContent(current, content)),
      updateStyle: <K extends QrcodeStyleKey>(key: K, patch: Partial<QrcodeStyles[K]>) =>
        apply((current) => patchQrcodeStyle(current, key, patch)),
      setIcon: (icon: QrIcon | null) => apply((current) => setQrcodeIcon(current, icon)),
      updatePersonalize: (patch: Parameters<typeof patchQrcodePersonalize>[1]) =>
        apply((current) => patchQrcodePersonalize(current, patch)),
    }),
    [apply],
  );

  return { layoutId, layer, ...actions };
}
