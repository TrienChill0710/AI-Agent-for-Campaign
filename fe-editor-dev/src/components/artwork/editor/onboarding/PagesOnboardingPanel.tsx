'use client';

import type React from 'react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Button from '@/components/system/Button/Button';
// TODO(pages-asset): ảnh export thẳng từ Figma nặng ~1.49MB — nén lại (webp / sharp / squoosh, ~150-300KB) rồi đổi import.
import pagesOnboardingIllustration from '@/assets/images/artwork/pages-onboarding-front-back.png';
import { PAGES_TUTORIAL_URL } from '@/constants/artwork.constants';
import styles from '@/styles/artwork/editor/onboarding/PagesOnboardingPanel.module.css';

export interface PagesOnboardingPanelProps {
  onGotIt: () => void;
  onDismissForSession: () => void;
}

/**
 * First-open Pages onboarding: full-viewport blurred backdrop (below the
 * Pages popover's `z-index: 90`) + a left-anchored panel with the intro copy,
 * a single illustration asset, and "View tutorial" / "Got it".
 * Figma 9924:22760 ("Onboard"), panel node `9924:16400`.
 */
export default function PagesOnboardingPanel({
  onGotIt,
  onDismissForSession,
}: PagesOnboardingPanelProps): React.ReactElement | null {
  const gotItRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    gotItRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onDismissForSession();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onDismissForSession]);

  if (typeof document === 'undefined') return null;

  const handleViewTutorial = () => {
    window.open(PAGES_TUTORIAL_URL, '_blank', 'noopener,noreferrer');
    onDismissForSession();
  };

  return createPortal(
    <div className={styles.overlay}>
      <div className={styles.scrim} onClick={onDismissForSession} aria-hidden='true' />
      <div
        role='dialog'
        aria-modal='false'
        aria-label='Pages onboarding'
        className='pointer-events-auto absolute top-4 bottom-4 left-4 flex w-89.25 flex-col items-end justify-between overflow-clip rounded-2xl bg-(--background-common-surface) px-4 py-6 shadow-(--effect-elevation-bottom-100)'
      >
        <div className='flex w-full flex-col items-start gap-6'>
          <div className='flex w-full flex-col items-start gap-3'>
            <p className='t20-semibold w-full text-black'>Pages</p>
            <p className='t14-medium text-(--content-neutral-medium)'>
              Create a page for each part of your product that needs its own print file, like the
              front and back of a shirt.
            </p>
          </div>
          <div className='relative aspect-1086/1448 w-full shrink-0'>
            <Image
              src={pagesOnboardingIllustration}
              alt='Example: front and back print files for a t-shirt'
              fill
              className='object-cover'
              sizes='357px'
            />
          </div>
        </div>
        <div className='flex shrink-0 items-start gap-3'>
          <Button variant='outline' color='neutral' size='large' onPress={handleViewTutorial}>
            View tutorial
          </Button>
          <Button ref={gotItRef} variant='fill' color='primary' size='large' onPress={onGotIt}>
            Got it
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
