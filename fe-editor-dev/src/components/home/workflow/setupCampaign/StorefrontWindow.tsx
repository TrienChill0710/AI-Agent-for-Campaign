'use client';

import Image from 'next/image';
import { HOME_IMAGE } from '@/constants/home.constant';
import { WINDOW_LAYER, WORKFLOW_FRAME } from '@/constants/homeWorkflow.constant';
import { at } from '@/utils/homeWorkflow.util';

export function StorefrontWindow() {
  return (
    <Image
      src={HOME_IMAGE.campaignWindow}
      alt='Product page on the storefront'
      width={WINDOW_LAYER.w}
      height={WINDOW_LAYER.h}
      className='absolute'
      unoptimized
      style={{
        ...at(WINDOW_LAYER.x, WINDOW_LAYER.y),
        width: `${(WINDOW_LAYER.w / WORKFLOW_FRAME.w) * 100}%`,
        height: `${(WINDOW_LAYER.h / WORKFLOW_FRAME.h) * 100}%`,
      }}
      priority
    />
  );
}

/**
 * The personalizer popover, sliding in from the right.
 *
 * The pink ring cycles through the slots on a timer. It runs off setTimeout
 * keyed to the active slot rather than a fixed setInterval, so clicking a slot
 * restarts the countdown from there.
 */
