'use client';

import { type ComponentType, useEffect, useRef, useState } from 'react';

import { BuildAssetsIllustration } from './workflow/BuildAssetsIllustration';
import { CreateArtworkIllustration } from './workflow/CreateArtworkIllustration';
import { CreateMockupIllustration } from './workflow/CreateMockupIllustration';
import { ManageOrdersIllustration } from './workflow/ManageOrdersIllustration';
import { SetupCampaignIllustration } from './workflow/SetupCampaignIllustration';
import { Stepper } from './workflow/Stepper';
import { CAMPAIGN_STEPS, STEPS, WORKFLOW_FRAME } from '@/constants/homeWorkflow.constant';
import type { WorkflowStepId } from '@/interfaces/home.interface';

/**
 * Which illustration each step draws.
 *
 * Typed as a full `Record<WorkflowStepId, ...>` on purpose: TypeScript then refuses to
 * compile if a step is added without one, which is the exhaustiveness an enum
 * is usually reached for.
 *
 * `setup` has none — clicking it jumps straight to `artwork`, so it is never
 * the active step.
 */
const STEP_ILLUSTRATION: Record<WorkflowStepId, ComponentType | null> = {
  build: BuildAssetsIllustration,
  setup: null,
  artwork: CreateArtworkIllustration,
  mockup: CreateMockupIllustration,
  campaign: SetupCampaignIllustration,
  orders: ManageOrdersIllustration,
};

const ILLUSTRATED_STEPS = (Object.keys(STEP_ILLUSTRATION) as WorkflowStepId[]).filter(
  (step) => STEP_ILLUSTRATION[step] !== null,
);

function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setScale(Math.min(1, el.clientWidth / WORKFLOW_FRAME.w));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, scale };
}

export default function WorkflowShowcase() {
  const [activeStep, setActiveStep] = useState<WorkflowStepId>('build');
  const { ref: fitRef, scale } = useFitScale();

  const isCampaignOpen = activeStep === 'setup' || CAMPAIGN_STEPS.includes(activeStep);
  const visibleSteps = STEPS.filter((step) => !step.child || isCampaignOpen);

  return (
    <div ref={fitRef} className='w-full' style={{ height: WORKFLOW_FRAME.h * scale }}>
      <section
        className='relative h-132 w-(--width-home-workflow-frame) origin-top-left overflow-hidden rounded-2xl bg-(--background-common-canvas)'
        style={{ transform: `scale(${scale})` }}
      >
        <div
          aria-hidden
          className='pointer-events-none absolute inset-0'
          style={{
            backgroundImage:
              'radial-gradient(circle at 9px 17px, var(--border-neutral-light) 0 1.1px, transparent 1.1px)',
            backgroundSize: '18px 34px',
            backgroundPosition: '8px 0',
          }}
        />

        {/* Every layer stays mounted and only fades: unmounting would make the
            next step reload its images and flash white on each click. */}
        {ILLUSTRATED_STEPS.map((step) => {
          const Illustration = STEP_ILLUSTRATION[step];
          const isActive = activeStep === step;

          return (
            <div
              key={step}
              aria-hidden={!isActive}
              className={`pointer-events-none absolute inset-0 transition-all duration-300 ease-out ${
                isActive ? 'scale-100 opacity-100' : 'scale-98 opacity-0'
              }`}
            >
              {isActive && Illustration && <Illustration />}
            </div>
          );
        })}

        <Stepper
          steps={visibleSteps}
          activeStep={activeStep}
          isCampaignOpen={isCampaignOpen}
          onSelect={setActiveStep}
        />
      </section>
    </div>
  );
}
