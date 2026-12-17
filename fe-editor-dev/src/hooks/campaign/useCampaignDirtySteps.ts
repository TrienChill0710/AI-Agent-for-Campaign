'use client';

import { useCallback, useRef, useState } from 'react';
import type { CampaignDirtyStep } from '@/lib/campaign/campaignSaveRequest';

const NO_STEPS: ReadonlySet<CampaignDirtyStep> = new Set();

/**
 * What the user changed in the campaign since it was last saved, per step. Each change bumps
 * the step's revision, so a save marks a step clean only if it did not change again while
 * the save was running.
 */
export function useCampaignDirtySteps() {
  const [dirtySteps, setDirtySteps] = useState(NO_STEPS);
  const revisionsRef = useRef(new Map<CampaignDirtyStep, number>());

  const markDirty = useCallback((step: CampaignDirtyStep) => {
    const revisions = revisionsRef.current;
    revisions.set(step, (revisions.get(step) ?? 0) + 1);
    setDirtySteps((prev) => (prev.has(step) ? prev : new Set([...prev, step])));
  }, []);

  /**
   * Call when a save of `steps` starts. Call the returned function once the save succeeded:
   * it marks clean, and returns, the steps that did not change since.
   */
  const beginSave = useCallback((steps: Iterable<CampaignDirtyStep>) => {
    const started = new Map(
      [...steps].map((step) => [step, revisionsRef.current.get(step) ?? 0] as const),
    );
    return (): ReadonlySet<CampaignDirtyStep> => {
      const saved = new Set(
        [...started]
          .filter(([step, revision]) => (revisionsRef.current.get(step) ?? 0) === revision)
          .map(([step]) => step),
      );
      setDirtySteps((prev) =>
        [...prev].some((step) => saved.has(step))
          ? new Set([...prev].filter((step) => !saved.has(step)))
          : prev,
      );
      return saved;
    };
  }, []);

  const reset = useCallback(() => setDirtySteps(NO_STEPS), []);

  return { dirtySteps, isDirty: dirtySteps.size > 0, markDirty, beginSave, reset };
}
