'use client';

import type React from 'react';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import type { ArtworkFillMode, ArtworkPlacement } from '@makeit-pod/core/shared/geometry/fit';
import type { BlendingMode, PrintAreaTransform } from '@makeit-pod/core/mockup/model/mockup';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import Divider from '@/components/common/Divider';
import { AlignmentSection } from './AlignmentSection';
import { AppearancesSection } from './AppearancesSection';
import { ArtworkPlacementSection } from './ArtworkPlacementSection';
import { TransformSection } from './TransformSection';

export const PrintAreaPropertiesPanel: React.FC = () => {
  const printAreaTransform = useMockupEditorStore((s) => s.printAreaTransform);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const printAreas = usePrintAreas();
  const selectedPA = printAreas.find((pa) => pa.id === selectedPrintAreaId);

  const setPrintAreaTransform = (
    u: PrintAreaTransform | ((p: PrintAreaTransform) => PrintAreaTransform),
  ) =>
    useMockupEditorStore.setState((s) => ({
      printAreaTransform:
        typeof u === 'function'
          ? (u as (p: PrintAreaTransform) => PrintAreaTransform)(s.printAreaTransform)
          : u,
    }));

  const handleAlign = (type: AlignmentType) => {
    useMockupEditorStore.setState({ alignmentAction: { type, timestamp: Date.now() } });
  };

  const handleTransformChange = (values: {
    width: number;
    height: number;
    rotation: number;
    lockAspectRatio: boolean;
  }) => {
    setPrintAreaTransform((prev) => ({
      ...prev,
      ...values,
    }));
  };

  const handleFlipHorizontal = () => {
    useMockupEditorStore.setState({ flipAction: { type: 'horizontal', timestamp: Date.now() } });
  };

  const handleFlipVertical = () => {
    useMockupEditorStore.setState({ flipAction: { type: 'vertical', timestamp: Date.now() } });
  };

  const handleRotate90 = () => {
    useMockupEditorStore.setState((s) => ({ rotate90Action: s.rotate90Action + 1 }));
  };

  const handleAppearancesChange = (values: { opacity: number; blendingMode: BlendingMode }) => {
    setPrintAreaTransform((prev) => ({
      ...prev,
      ...values,
    }));
  };

  const handlePositionChange = (position: ArtworkPlacement) => {
    if (!selectedPrintAreaId) return;
    const id = selectedPrintAreaId;
    setPrintAreas((prev) =>
      prev.map((pa) => (pa.id === id ? { ...pa, artworkPlacement: position } : pa)),
    );
  };

  const handleFillModeChange = (mode: ArtworkFillMode) => {
    if (!selectedPrintAreaId) return;
    const id = selectedPrintAreaId;
    setPrintAreas((prev) =>
      prev.map((pa) => (pa.id === id ? { ...pa, artworkFillMode: mode } : pa)),
    );
  };

  return (
    <div className='flex flex-col gap-5'>
      <div className='px-3.75'>
        <TransformSection
          alignment={<AlignmentSection onAlign={handleAlign} showTitle={false} layout='spread' />}
          values={{
            width: printAreaTransform.width,
            height: printAreaTransform.height,
            rotation: printAreaTransform.rotation,
            lockAspectRatio: printAreaTransform.lockAspectRatio,
          }}
          onChange={handleTransformChange}
          onFlipHorizontal={handleFlipHorizontal}
          onFlipVertical={handleFlipVertical}
          onRotate90={handleRotate90}
        />
      </div>

      <Divider className='-mb-px' />

      <div className='px-3.75'>
        <AppearancesSection
          values={{
            opacity: printAreaTransform.opacity,
            blendingMode: printAreaTransform.blendingMode,
          }}
          onChange={handleAppearancesChange}
        />
      </div>

      <Divider className='-mb-px' />

      <div className='px-3.75'>
        <ArtworkPlacementSection
          position={selectedPA?.artworkPlacement ?? 'center'}
          fillMode={selectedPA?.artworkFillMode ?? 'fill'}
          onPositionChange={handlePositionChange}
          onFillModeChange={handleFillModeChange}
        />
      </div>
    </div>
  );
};
