'use client';

import { StorefrontWindow } from './setupCampaign/StorefrontWindow';
import { TurbanPicker } from './setupCampaign/TurbanPicker';

export function SetupCampaignIllustration() {
  return (
    // Pinned to the light palette: the overlays below are registered against
    // baked screenshots, which stay light whatever theme the page is in.
    <div data-theme='light' className='pointer-events-none relative h-full w-full'>
      <StorefrontWindow />
      <TurbanPicker />
    </div>
  );
}
