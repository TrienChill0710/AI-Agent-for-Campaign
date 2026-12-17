'use client';

import { type MotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';

const SPRING = { stiffness: 520, damping: 44, mass: 1, restDelta: 0.001, restSpeed: 0.015 };

export const SIDEBAR_COLLAPSED_WIDTH = 80;
export const SIDEBAR_EXPANDED_WIDTH = 260;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export function useSidebarMotion(isCollapsed: boolean) {
  const reduceMotion = useReducedMotion();
  const spring = useSpring(isCollapsed ? 0 : 1, SPRING);
  const isUserToggle = useRef(false);

  useLayoutEffect(() => {
    const next = isCollapsed ? 0 : 1;
    if (isUserToggle.current && !reduceMotion) spring.set(next);
    else spring.jump(next);
    isUserToggle.current = false;
  }, [isCollapsed, reduceMotion, spring]);

  const progress = useTransform(spring, clamp);
  const width = useTransform(
    progress,
    (p) => SIDEBAR_COLLAPSED_WIDTH + (SIDEBAR_EXPANDED_WIDTH - SIDEBAR_COLLAPSED_WIDTH) * p,
  );
  const label = useTransform(progress, (p) => smoothstep(0.25, 0.76, p));
  const wordmark = useTransform(progress, (p) => smoothstep(0.38, 0.78, p));
  const brand = useTransform(progress, (p) => smoothstep(0.3, 0.74, p));
  const mini = useTransform(progress, (p) => 1 - smoothstep(0.16, 0.55, p));

  return {
    progress,
    markUserToggle: () => {
      isUserToggle.current = true;
    },
    style: {
      width,
      '--sidebar-p': progress,
      '--sidebar-label': label,
      '--sidebar-wordmark': wordmark,
      '--sidebar-brand': brand,
      '--sidebar-mini': mini,
    } as Record<string, MotionValue<number>>,
  };
}
