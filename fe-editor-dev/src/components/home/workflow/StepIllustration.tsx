'use client';

import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import type { WorkflowStepId } from '@/interfaces/home.interface';

/**
 * Flat screenshot for a step.
 *
 * Served unoptimized: Next resizes to 1200px for a 1132px slot, a fractional
 * downscale that blurs the 9px UI text inside these captures.
 */
const STEP_IMAGES: Partial<Record<WorkflowStepId, { src: string; alt: string }>> = {
  orders: {
    src: HOME_IMAGE.manageOrders,
    alt: 'Danh sách đơn hàng và print file',
  },
};

export function StepIllustration({ step }: { step: WorkflowStepId }) {
  const image = STEP_IMAGES[step];
  if (!image) return null;

  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={1132}
      height={528}
      className='pointer-events-none absolute inset-0 h-full w-full'
      unoptimized
      priority
    />
  );
}
