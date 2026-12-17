import type { BlendingMode } from '@makeit-pod/core/mockup/model/mockup';

export function getPrintAreaCompositeOperation(
  blendingMode: BlendingMode,
): GlobalCompositeOperation {
  return blendingMode === 'normal' ? 'source-over' : (blendingMode as GlobalCompositeOperation);
}
