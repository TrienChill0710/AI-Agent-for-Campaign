'use client';

import { Component } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { useSharedLayerOnboardingStore } from '@/stores/sharedLayerOnboardingStore';

const HOVER_ONBOARDING_DELAY_MS = 300;
const HOVER_TOOLTIP_DELAY_MS = 1600;

type SharedLayerToolbarButtonProps = {
  label: string;
  active?: boolean;
  onClick?: () => void;
};

export default function SharedLayerToolbarButton({
  label,
  active = false,
  onClick,
}: SharedLayerToolbarButtonProps): React.ReactElement {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const onboardingTimerRef = useRef<number | null>(null);
  const isPanelOpen = useSharedLayerOnboardingStore((state) => state.isPanelOpen);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (onboardingTimerRef.current !== null) {
      window.clearTimeout(onboardingTimerRef.current);
      onboardingTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (!isPanelOpen) return;
    clearTimer();
    setIsTooltipOpen(false);
  }, [isPanelOpen, clearTimer]);

  const handleMouseEnter = () => {
    clearTimer();
    onboardingTimerRef.current = window.setTimeout(() => {
      onboardingTimerRef.current = null;
      useSharedLayerOnboardingStore.getState().requestHoverOnboarding();
    }, HOVER_ONBOARDING_DELAY_MS);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (useSharedLayerOnboardingStore.getState().isPanelOpen) return;
      setIsTooltipOpen(true);
    }, HOVER_TOOLTIP_DELAY_MS);
  };

  const handleMouseLeave = () => {
    clearTimer();
    setIsTooltipOpen(false);
  };

  const openOnboarding = (event: React.MouseEvent) => {
    event.stopPropagation();
    setIsTooltipOpen(false);
    useSharedLayerOnboardingStore.getState().openPanel();
  };

  return (
    <div className='relative' onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <ToolbarButton
        iconNode={<Component size={20} className='text-(--content-primary-default)' />}
        label={label}
        ariaLabel={label}
        selected={active}
        onClick={onClick}
      />
      {isTooltipOpen ? (
        <div className='absolute bottom-full left-1/2 z-20 -translate-x-1/2 pb-1'>
          <button
            type='button'
            className='cursor-pointer whitespace-nowrap rounded-xl bg-(--background-neutral-strong) px-2 py-1 t10-medium text-(--content-others-inverse)'
            onMouseDown={(event) => event.stopPropagation()}
            onClick={openOnboarding}
          >
            What are share layers?
          </button>
        </div>
      ) : null}
    </div>
  );
}
