'use client';

import { motion } from 'motion/react';
import type React from 'react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import Button from '@/components/system/Button/Button';
import styles from '@/styles/artwork/editor/onboarding/PagesOnboardingPanel.module.css';

export interface OnboardingSidePanelProps {
  ariaLabel: string;
  title: string;
  description: React.ReactNode;
  animation: React.ReactNode;
  tutorialUrl: string;
  onGotIt: () => void;
  onDismissForSession: () => void;
}

export default function OnboardingSidePanel({
  ariaLabel,
  title,
  description,
  animation,
  tutorialUrl,
  onGotIt,
  onDismissForSession,
}: OnboardingSidePanelProps): React.ReactElement | null {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onDismissForSession();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onDismissForSession]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className={styles.overlay}>
      <div className={styles.scrim} onClick={onDismissForSession} aria-hidden='true' />
      <motion.div
        role='dialog'
        aria-modal='false'
        aria-label={ariaLabel}
        className='pointer-events-auto absolute top-4 bottom-4 left-4 flex w-91.75 flex-col overflow-clip rounded-2xl bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)'
        initial={{ x: -400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -400, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className='flex w-full shrink-0 flex-col items-start gap-3 px-4 py-6'>
          <p className='t20-semibold w-full text-black'>{title}</p>
          <p className='t14-medium w-full text-(--content-neutral-medium)'>{description}</p>
        </div>
        <div className='flex min-h-0 flex-1 items-start justify-center'>{animation}</div>
        <div className='flex shrink-0 items-center justify-end gap-2.5 px-4 py-6'>
          <Button
            variant='outline'
            color='neutral'
            size='medium'
            onPress={() => window.open(tutorialUrl, '_blank', 'noopener,noreferrer')}
          >
            View tutorial
          </Button>
          <Button variant='fill' color='neutral' size='medium' onPress={onGotIt}>
            Got it
          </Button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
