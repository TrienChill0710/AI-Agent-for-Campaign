'use client';

import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { createToolOnboardingSeen } from '@/hooks/artwork/editor/toolOnboardingSeen';

export type ImageToolOnboardingKind = 'dynamic-image' | 'placeholder';

const onboardingSeen = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'image');

export function hasImageToolOnboardingSeen(kind: ImageToolOnboardingKind): boolean {
  return onboardingSeen.hasSeen(kind);
}

export function markImageToolOnboardingSeen(kind: ImageToolOnboardingKind): void {
  onboardingSeen.markSeen(kind);
}
