import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_HELD_STATE,
  SNAP_SCREEN_RELEASE_PX,
  snapThresholdForZoom,
  type GuideLine,
  type SnapHeldAxis,
  type SnapHeldState,
  type SnapResult,
  type SpacingGuide,
} from '@makeit-pod/core/shared/geometry/snap';

export const EMPTY_GUIDES: GuideLine[] = [];
export const EMPTY_SPACING: SpacingGuide[] = [];

export function snapThresholdsForZoom(zoom: number): {
  threshold: number;
  releaseThreshold: number;
} {
  return {
    threshold: snapThresholdForZoom(zoom),
    releaseThreshold: snapThresholdForZoom(zoom, SNAP_SCREEN_RELEASE_PX),
  };
}

function nextHeldForAxis(
  guides: GuideLine[],
  orientation: 'v' | 'h',
  snappedOrigin: number,
): SnapHeldAxis | null {
  const guide = guides.find((g) => g.orientation === orientation);
  return guide ? { origin: snappedOrigin, guidePosition: guide.position } : null;
}

function shallowEqualGuides(a: GuideLine[], b: GuideLine[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].orientation !== b[i].orientation || a[i].position !== b[i].position) return false;
  }
  return true;
}

function shallowEqualSpacing(a: SpacingGuide[], b: SpacingGuide[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].orientation !== b[i].orientation || a[i].value !== b[i].value) return false;
  }
  return true;
}

/**
 * Guide overlay state shared by the artwork and mockup editors: Alt disables
 * snapping, a per-axis hold keeps the element glued to its guide (hysteresis),
 * and guide renders are throttled to one per animation frame.
 */
export function useSnapGuideState() {
  const [guides, setGuides] = useState<GuideLine[]>(EMPTY_GUIDES);
  const [spacingGuides, setSpacingGuides] = useState<SpacingGuide[]>(EMPTY_SPACING);
  const altKeyRef = useRef(false);
  // Reset on drag end so a hold from a previous drag in another coordinate
  // frame can never mis-fire.
  const heldRef = useRef<SnapHeldState>(EMPTY_HELD_STATE);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) altKeyRef.current = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (!e.altKey) altKeyRef.current = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const applyGuides = useCallback((g: GuideLine[], s: SpacingGuide[]) => {
    setGuides((prev) => (shallowEqualGuides(prev, g) ? prev : g));
    setSpacingGuides((prev) => (shallowEqualSpacing(prev, s) ? prev : s));
  }, []);

  const pendingGuidesRef = useRef<{ g: GuideLine[]; s: SpacingGuide[] } | null>(null);
  const guidesRafRef = useRef<number | null>(null);
  const flushGuides = useCallback(() => {
    guidesRafRef.current = null;
    const pending = pendingGuidesRef.current;
    pendingGuidesRef.current = null;
    if (pending) applyGuides(pending.g, pending.s);
  }, [applyGuides]);
  const scheduleApplyGuides = useCallback(
    (g: GuideLine[], s: SpacingGuide[]) => {
      pendingGuidesRef.current = { g, s };
      if (guidesRafRef.current === null) {
        guidesRafRef.current = requestAnimationFrame(flushGuides);
      }
    },
    [flushGuides],
  );
  useEffect(
    () => () => {
      if (guidesRafRef.current !== null) {
        cancelAnimationFrame(guidesRafRef.current);
        guidesRafRef.current = null;
      }
    },
    [],
  );

  const finishSnapTick = useCallback(
    (result: SnapResult) => {
      heldRef.current = {
        x: nextHeldForAxis(result.guides, 'v', result.x),
        y: nextHeldForAxis(result.guides, 'h', result.y),
      };
      scheduleApplyGuides(result.guides, result.spacingGuides);
    },
    [scheduleApplyGuides],
  );

  const clearGuides = useCallback(() => {
    heldRef.current = EMPTY_HELD_STATE;
    scheduleApplyGuides(EMPTY_GUIDES, EMPTY_SPACING);
  }, [scheduleApplyGuides]);

  return { guides, spacingGuides, altKeyRef, heldRef, finishSnapTick, clearGuides };
}
