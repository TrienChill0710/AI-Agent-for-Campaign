import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import CrosswordTextStyleSection from './CrosswordTextStyleSection';

export default function CrosswordMultiDesignTab(): React.ReactElement {
  return (
    <>
      <ArtworkTransformSection />
      <AppearancesSection />
      <SectionDivider />
      <CrosswordTextStyleSection />
    </>
  );
}
