'use client';

import type React from 'react';
import { Link } from 'lucide-react';
import FlipHorizontalIcon from '@/assets/icons/flip-horizontal.svg';
import FlipVerticalIcon from '@/assets/icons/flip-vertical.svg';
import Rotate90 from '@/assets/icons/rotate-90.svg';

import { IconButton } from '@/components/common/IconButton';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';

interface TransformValues {
  width: number;
  height: number;
  rotation: number;
  lockAspectRatio?: boolean;
}

interface TransformSectionProps<T extends TransformValues> {
  values: T;
  onChange?: (values: T) => void;
  onFlipHorizontal?: () => void;
  onFlipVertical?: () => void;
  onRotate90?: () => void;
  widthMin?: number;
  heightMin?: number;
  rotationMin?: number;
  rotationMax?: number;
  alignment?: React.ReactNode;
}

export function TransformSection<T extends TransformValues>({
  values,
  onChange,
  onFlipHorizontal,
  onFlipVertical,
  onRotate90,
  widthMin = 10,
  heightMin = 10,
  rotationMin = -180,
  rotationMax = 180,
  alignment,
}: TransformSectionProps<T>) {
  const handleWidthChange = (newWidth: number) => {
    if (values.lockAspectRatio && values.width > 0) {
      const ratio = values.height / values.width;
      onChange?.({
        ...values,
        width: newWidth,
        height: Math.round(newWidth * ratio),
      });
    } else {
      onChange?.({ ...values, width: newWidth });
    }
  };

  const handleHeightChange = (newHeight: number) => {
    if (values.lockAspectRatio && values.height > 0) {
      const ratio = values.width / values.height;
      onChange?.({
        ...values,
        height: newHeight,
        width: Math.round(newHeight * ratio),
      });
    } else {
      onChange?.({ ...values, height: newHeight });
    }
  };

  const handleRotationChange = (newRotation: number) => {
    const range = rotationMax - rotationMin;
    onChange?.({
      ...values,
      rotation: range <= 360 ? normalizeRotationDeg(newRotation) : newRotation,
    });
  };

  const toggleAspectRatio = () => {
    onChange?.({ ...values, lockAspectRatio: !values.lockAspectRatio });
  };

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center gap-1'>
        <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>Transform</p>
        <span className='t10-medium text-(--content-neutral-medium)'>px</span>
      </div>

      {alignment}

      <div className='flex flex-col gap-2'>
        <div className='flex gap-2 items-center'>
          <LabeledNumberInput
            label='W'
            value={values.width}
            onChange={handleWidthChange}
            min={widthMin}
            integerOnly
            tooltip='Width'
          />
          <LabeledNumberInput
            label='H'
            value={values.height}
            onChange={handleHeightChange}
            min={heightMin}
            integerOnly
            tooltip='Height'
          />
          {values.lockAspectRatio !== undefined && (
            <IconButton
              onClick={toggleAspectRatio}
              size='sm'
              isActive={values.lockAspectRatio}
              aria-label={values.lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            >
              <Link size={16} />
            </IconButton>
          )}
        </div>
        <div className='flex gap-2 items-center'>
          <LabeledNumberInput
            icon={Rotate90}
            value={values.rotation}
            onChange={handleRotationChange}
            min={rotationMin}
            max={rotationMax}
            integerOnly
            allowNegative
            suffix='°'
            suffixInline
            tooltip='Rotation'
          />
          <div className='flex gap-3 items-center'>
            <IconButton
              onClick={onRotate90}
              title='Rotate 90°'
              aria-label='Rotate 90 degrees'
              size='sm'
            >
              <Rotate90 className='w-4 h-4 text-(--content-neutral-medium)' />
            </IconButton>
            <IconButton
              onClick={onFlipHorizontal}
              title='Flip horizontal'
              aria-label='Flip horizontally'
              size='sm'
            >
              <FlipHorizontalIcon className='w-4 h-4 text-(--content-neutral-medium)' />
            </IconButton>
            <IconButton
              onClick={onFlipVertical}
              title='Flip vertical'
              aria-label='Flip vertically'
              size='sm'
            >
              <FlipVerticalIcon className='w-4 h-4 text-(--content-neutral-medium)' />
            </IconButton>
          </div>
        </div>
      </div>
    </div>
  );
}
