'use client';

import { Sparkles } from 'lucide-react';
import { ColorwayPicker } from './createMockup/ColorwayPicker';
import { FeatureBadge } from './createMockup/FeatureBadge';
import { PrintAreaOverlay } from './createMockup/PrintAreaOverlay';
import { ShirtLayer } from './createMockup/ShirtLayer';

/** Figma 348:56488 — mockup editor with capability callouts. */
export function CreateMockupIllustration() {
  return (
    <div className='pointer-events-none relative h-full w-full'>
      <ShirtLayer />
      <PrintAreaOverlay />

      <FeatureBadge
        x={770}
        y={75}
        delay={0.3}
        shadow='primary'
        icon={<Sparkles size={14} className='text-(--content-primary-default)' />}
      >
        3D Displacement &amp; Smart Warp
      </FeatureBadge>

      {/* x=390 gives this badge the same 81px overhang past the mockup canvas
          (which spans 472–924) as the badge on the right, so the two read as
          a balanced pair instead of one drifting off to the left. */}
      <FeatureBadge x={390} y={140} delay={0.2} shadow='neutral'>
        ✨ Ultra HD Fabric Texture
      </FeatureBadge>

      <ColorwayPicker />
    </div>
  );
}
