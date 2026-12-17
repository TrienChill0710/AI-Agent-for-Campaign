'use client';

import { motion } from 'motion/react';
import { PILL, STEPPER_SPRING } from '@/constants/homeWorkflow.constant';
import type { Step } from '@/interfaces/home.interface';

/**
 * The step label.
 *
 * The active one carries `layoutId` so motion glides the white pill between
 * rows instead of cross-fading it. `layout="position"` keeps it to movement:
 * plain `layout` would animate size via transform: scale and squash the text.
 */
export function StepLabel({
  step,
  isActive,
  isCampaignOpen,
}: {
  step: Step;
  isActive: boolean;
  isCampaignOpen: boolean;
}) {
  if (isActive) {
    return (
      <motion.span
        layoutId='active-workflow-pill'
        layout='position'
        className={`${PILL} bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)`}
        transition={STEPPER_SPRING}
      >
        <span className='t14-medium text-(--content-neutral-strong)'>{step.label}</span>
      </motion.span>
    );
  }

  return (
    <span
      className={`${PILL} w-fit transition-all duration-150 hover:bg-(--background-common-surface)/60`}
    >
      <span
        className={`t14-medium transition-colors duration-150 ${
          // While the group is open, "Setup your campaign" is its heading, so it
          // reads darker than the steps not reached yet.
          step.id === 'setup' && isCampaignOpen
            ? 'text-(--content-neutral-strong)'
            : 'text-(--content-neutral-light) hover:text-(--content-neutral-medium)'
        }`}
      >
        {step.label}
      </span>
    </span>
  );
}
