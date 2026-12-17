'use client';

import { useCallback, useEffect, useState } from 'react';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { createToolOnboardingSeen } from '@/hooks/artwork/editor/toolOnboardingSeen';

const onboardingSeen = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'pages');

/**
 * Shows the Pages onboarding panel the first time the Pages dropdown opens.
 * "Got it" persists the seen flag (never shown again); dismissing any other
 * way (Esc / backdrop click) only hides it for this session.
 */
export function useArtworkPagesOnboarding(isDropdownOpen: boolean) {
  const [hasSeen, setHasSeen] = useState(() => onboardingSeen.hasSeen('intro'));
  const [hiddenForSession, setHiddenForSession] = useState(false);

  useEffect(() => {
    if (isDropdownOpen) return;
    // Popover closed — reset the session hide so a fresh open re-evaluates.
    setHiddenForSession(false);
  }, [isDropdownOpen]);

  const showOnboarding = isDropdownOpen && !hasSeen && !hiddenForSession;

  const gotIt = useCallback(() => {
    onboardingSeen.markSeen('intro');
    setHasSeen(true);
  }, []);

  const hideForSession = useCallback(() => {
    setHiddenForSession(true);
  }, []);

  return { showOnboarding, gotIt, hideForSession };
}
