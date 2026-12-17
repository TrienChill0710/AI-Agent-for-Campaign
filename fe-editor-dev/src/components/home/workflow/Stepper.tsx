'use client';

import { StepRow } from './stepper/StepRow';
import type { Step, WorkflowStepId } from '@/interfaces/home.interface';
import { at } from '@/utils/homeWorkflow.util';

export function Stepper({
  steps,
  activeStep,
  isCampaignOpen,
  onSelect,
}: {
  steps: Step[];
  activeStep: WorkflowStepId;
  isCampaignOpen: boolean;
  onSelect: (id: WorkflowStepId) => void;
}) {
  return (
    <nav
      className={`absolute z-10 w-fit rounded-2xl ${isCampaignOpen ? '' : 'p-2'}`}
      style={at(12, 12)}
    >
      <ul className={`flex flex-col ${isCampaignOpen ? 'gap-2' : 'gap-1'}`}>
        {steps.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            isActive={step.id === activeStep}
            isCampaignOpen={isCampaignOpen}
            // Clicking the group heading jumps straight to its first sub-step.
            onSelect={() => onSelect(step.id === 'setup' ? 'artwork' : step.id)}
          />
        ))}
      </ul>
    </nav>
  );
}
