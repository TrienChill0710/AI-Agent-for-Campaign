import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import CrosswordTransformSection from './CrosswordTransformSection';
import CrosswordContentSection from './CrosswordContentSection';
import CrosswordTextStyleSection from './CrosswordTextStyleSection';
import CrosswordBackgroundSection from './CrosswordBackgroundSection';
import CrosswordStrokeSection from './CrosswordStrokeSection';

export default function CrosswordDesignTab(): React.ReactElement {
  return (
    <>
      <CrosswordTransformSection />
      <AppearancesSection />
      <SectionDivider />
      <CrosswordContentSection />
      <SectionDivider />
      <CrosswordTextStyleSection />
      <SectionDivider />
      <CrosswordBackgroundSection />
      <SectionDivider />
      <CrosswordStrokeSection />
    </>
  );
}
