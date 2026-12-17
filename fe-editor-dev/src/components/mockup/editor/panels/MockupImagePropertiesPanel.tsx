'use client';

import type React from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import type { BlendingMode, MockupImageTransform } from '@makeit-pod/core/mockup/model/mockup';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import Divider from '@/components/common/Divider';
import { AlignmentSection } from './AlignmentSection';
import { AppearancesSection } from './AppearancesSection';
import { TransformSection } from './TransformSection';
import { ImageFillSection } from './ImageFillSection';

export const MockupImagePropertiesPanel: React.FC = () => {
  const mockupImageTransform = useMockupEditorStore((s) => s.mockupImageTransform);
  const setMockupImageTransform = (
    u: MockupImageTransform | ((p: MockupImageTransform) => MockupImageTransform),
  ) =>
    useMockupEditorStore.setState((s) => ({
      mockupImageTransform:
        typeof u === 'function'
          ? (u as (p: MockupImageTransform) => MockupImageTransform)(s.mockupImageTransform)
          : u,
    }));

  const handleAlign = (type: AlignmentType) => {
    useMockupEditorStore.setState({ alignmentAction: { type, timestamp: Date.now() } });
  };

  const handleTransformChange = (values: { width: number; height: number; rotation: number }) => {
    setMockupImageTransform((prev) => ({
      ...prev,
      ...values,
      scaleX: prev.scaleX,
      scaleY: prev.scaleY,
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
    setMockupImageTransform((prev) => ({
      ...prev,
      ...values,
    }));
  };

  const handleFillModeChange = (fillMode: 'fill' | 'fit') => {
    setMockupImageTransform((prev) => ({
      ...prev,
      fillMode,
    }));
  };

  return (
    <div className='flex flex-col gap-5'>
      <div className='px-3.75'>
        <TransformSection
          alignment={<AlignmentSection onAlign={handleAlign} showTitle={false} layout='spread' />}
          values={{
            width: mockupImageTransform.width,
            height: mockupImageTransform.height,
            rotation: mockupImageTransform.rotation,
          }}
          onChange={handleTransformChange}
          onFlipHorizontal={handleFlipHorizontal}
          onFlipVertical={handleFlipVertical}
          onRotate90={handleRotate90}
          widthMin={1}
          heightMin={1}
          rotationMin={-360}
          rotationMax={360}
        />
      </div>

      <Divider className='-mb-px' />

      <div className='px-3.75'>
        <AppearancesSection
          values={{
            opacity: mockupImageTransform.opacity,
            blendingMode: mockupImageTransform.blendingMode,
          }}
          onChange={handleAppearancesChange}
        />
      </div>

      <Divider className='-mb-px' />

      <div className='px-3.75'>
        <ImageFillSection value={mockupImageTransform.fillMode} onChange={handleFillModeChange} />
      </div>
    </div>
  );
};
