import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';

export default function QrcodeMultiDesignTab(): React.ReactElement {
  return (
    <>
      <ArtworkTransformSection />
      <AppearancesSection />
    </>
  );
}
