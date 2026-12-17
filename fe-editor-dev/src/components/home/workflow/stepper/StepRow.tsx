'use client';

import { motion } from 'motion/react';
import { StepArrow } from './StepArrow';
import { StepConnector } from './StepConnector';
import { StepLabel } from './StepLabel';
import { STEPPER_SPRING } from '@/constants/homeWorkflow.constant';
import type { Step } from '@/interfaces/home.interface';

export function StepRow({
  step,
  isActive,
  isCampaignOpen,
  onSelect,
}: {
  step: Step;
  isActive: boolean;
  isCampaignOpen: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.li
      layout='position'
      transition={STEPPER_SPRING}
      className={`flex items-center gap-2 ${step.child ? 'pl-7' : ''}`}
    >
      <button
        type='button'
        onClick={onSelect}
        className='flex cursor-pointer items-center gap-5 text-left'
      >
        {step.child && <StepConnector isActive={isActive} />}
        <StepLabel step={step} isActive={isActive} isCampaignOpen={isCampaignOpen} />
      </button>

      {/* Separate <a>, not nested in the <button> — HTML forbids that. */}
      {isActive && <StepArrow step={step} />}
    </motion.li>
  );
}
