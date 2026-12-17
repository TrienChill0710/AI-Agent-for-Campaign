'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const ONBOARDING_HOVER_DELAY_MS = 1600;
const ONBOARDING_LEAVE_DELAY_MS = 150;

export interface PresetToolAction {
  key: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  onboardingOffsetY?: number;
  renderOnboarding: (onDismiss: () => void) => React.ReactNode;
}

export default function PresetToolActions({
  actions,
}: {
  actions: PresetToolAction[];
}): React.ReactElement {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const hideOnboarding = () => {
    clearTimer();
    setActiveKey(null);
  };

  const scheduleHide = () => {
    clearTimer();
    timerRef.current = setTimeout(() => setActiveKey(null), ONBOARDING_LEAVE_DELAY_MS);
  };

  const handleMouseEnter = (key: string, element: HTMLElement) => {
    clearTimer();
    if (key === activeKey) return;
    setActiveKey(null);
    timerRef.current = setTimeout(() => {
      setAnchorRect(element.getBoundingClientRect());
      setActiveKey(key);
    }, ONBOARDING_HOVER_DELAY_MS);
  };

  const activeAction = actions.find((action) => action.key === activeKey);

  return (
    <div className='flex shrink-0 flex-col gap-1 px-2 pt-0.5 pb-3'>
      {actions.map((action) => (
        <button
          key={action.key}
          type='button'
          className='flex w-full cursor-pointer items-center gap-3 rounded-xl py-2 pr-1 pl-2 text-left transition-colors hover:bg-(--background-neutral-light)'
          onClick={() => {
            hideOnboarding();
            action.onClick();
          }}
          onMouseEnter={(event) => handleMouseEnter(action.key, event.currentTarget)}
          onMouseLeave={scheduleHide}
        >
          {action.icon}
          <span className='t12-medium min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
            {action.label}
          </span>
        </button>
      ))}
      {activeAction &&
        anchorRect &&
        createPortal(
          <div
            className='fixed z-100'
            style={{
              left: anchorRect.right + 8,
              top: anchorRect.top + anchorRect.height / 2 + (activeAction.onboardingOffsetY ?? 0),
              transform: 'translateY(-50%)',
            }}
            onMouseEnter={clearTimer}
            onMouseLeave={scheduleHide}
          >
            {activeAction.renderOnboarding(hideOnboarding)}
          </div>,
          document.body,
        )}
    </div>
  );
}
