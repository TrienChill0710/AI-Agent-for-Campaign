'use client';

import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { createToolOnboardingSeen } from '@/hooks/artwork/editor/toolOnboardingSeen';

export type VectorToolOnboardingKind = 'dynamic-vector' | 'placeholder';

const onboardingSeen = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'vector');

export function hasVectorToolOnboardingSeen(kind: VectorToolOnboardingKind): boolean {
  return onboardingSeen.hasSeen(kind);
}

export function markVectorToolOnboardingSeen(kind: VectorToolOnboardingKind): void {
  onboardingSeen.markSeen(kind);
}
