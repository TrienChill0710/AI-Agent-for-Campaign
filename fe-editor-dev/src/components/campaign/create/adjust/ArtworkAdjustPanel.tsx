'use client';

import { Link } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import AlignBottomIcon from '@/assets/icons/campaign/align-bottom.svg';
import AlignCenterHIcon from '@/assets/icons/campaign/align-center-h.svg';
import AlignCenterVIcon from '@/assets/icons/campaign/align-center-v.svg';
import AlignLeftIcon from '@/assets/icons/campaign/align-left.svg';
import AlignRightIcon from '@/assets/icons/campaign/align-right.svg';
import AlignTopIcon from '@/assets/icons/campaign/align-top.svg';
import FlipHorizontalIcon from '@/assets/icons/flip-horizontal.svg';
import FlipVerticalIcon from '@/assets/icons/flip-vertical.svg';
import Rotate90 from '@/assets/icons/rotate-90.svg';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { AlignmentSection } from '@/components/mockup/editor/panels';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import type { TransformControls } from '../useTransformControls';
import styles from './AdjustPosition.module.css';

const ALIGN_ICONS = {
  left: AlignLeftIcon,
  'center-h': AlignCenterHIcon,
  right: AlignRightIcon,
  top: AlignTopIcon,
  'center-v': AlignCenterVIcon,
  bottom: AlignBottomIcon,
};

const iconBtnClass =
  'flex size-6 items-center justify-center rounded-full p-1 transition-colors cursor-pointer text-(--content-neutral-medium) hover:bg-(--background-neutral-light) hover:text-(--content-primary-default) outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)';
const iconBtnActiveClass =
  'flex size-6 items-center justify-center rounded-full p-1 transition-colors cursor-pointer bg-(--background-primary-subtle) text-(--content-primary-default) outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)';

interface ArtworkAdjustPanelProps {
  controls: TransformControls;
  showApplyForAll: boolean;
  onAlign: (type: AlignmentType) => void;
  onApplyForAll: () => void;
}

export default function ArtworkAdjustPanel({
  controls,
  showApplyForAll,
  onAlign,
  onApplyForAll,
}: ArtworkAdjustPanelProps) {
  const {
    width,
    height,
    rotation,
    lockAspectRatio,
    flipX,
    flipY,
    setRotation,
    handleWidthChange,
    handleHeightChange,
    toggleLock,
    rotate90,
    toggleFlipX,
    toggleFlipY,
  } = controls;

  return (
    <section
      aria-label='Adjust artwork'
      className={`flex w-68 flex-col gap-4 rounded-2xl bg-(--background-common-surface) p-4 ${styles.adjustPanel}`}
    >
      <AlignmentSection onAlign={onAlign} showTitle={false} layout='spread' icons={ALIGN_ICONS} />
      <div className='flex flex-col gap-2'>
        <div className='flex items-center gap-2'>
          <LabeledNumberInput
            label='W'
            value={width}
            onChange={handleWidthChange}
            min={1}
            integerOnly
            commitOnBlur
            revertWhenEmpty
            tooltip='Width'
            tooltipOffset={6}
            aria-label='Width'
          />
          <LabeledNumberInput
            label='H'
            value={height}
            onChange={handleHeightChange}
            min={1}
            integerOnly
            commitOnBlur
            revertWhenEmpty
            tooltip='Height'
            tooltipOffset={6}
            aria-label='Height'
          />
          <Tooltip content='Lock aspect ratio' offset={6}>
            <RACButton
              onPress={toggleLock}
              className={lockAspectRatio ? iconBtnActiveClass : iconBtnClass}
              aria-label='Lock aspect ratio'
              aria-pressed={lockAspectRatio}
            >
              <Link size={16} aria-hidden='true' />
            </RACButton>
          </Tooltip>
        </div>
        <div className='flex items-center gap-2'>
          <LabeledNumberInput
            icon={Rotate90}
            value={rotation}
            onChange={setRotation}
            min={-180}
            max={180}
            integerOnly
            allowNegative
            commitOnBlur
            revertWhenEmpty
            suffix={<span className='-ml-1 inline-block'>°</span>}
            suffixInline
            tooltip='Rotation'
            tooltipOffset={6}
            aria-label='Rotation'
          />
          <div className='flex items-center gap-3'>
            <Tooltip content='Rotate 90°' offset={6}>
              <RACButton onPress={rotate90} aria-label='Rotate 90 degrees' className={iconBtnClass}>
                <Rotate90 className='h-4 w-4' />
              </RACButton>
            </Tooltip>
            <Tooltip content='Flip horizontal' offset={6}>
              <RACButton
                onPress={toggleFlipX}
                aria-label='Flip horizontally'
                aria-pressed={flipX}
                className={flipX ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipHorizontalIcon className='h-4 w-4' />
              </RACButton>
            </Tooltip>
            <Tooltip content='Flip vertical' offset={6}>
              <RACButton
                onPress={toggleFlipY}
                aria-label='Flip vertically'
                aria-pressed={flipY}
                className={flipY ? iconBtnActiveClass : iconBtnClass}
              >
                <FlipVerticalIcon className='h-4 w-4' />
              </RACButton>
            </Tooltip>
          </div>
        </div>
      </div>
      {showApplyForAll && (
        <RACButton
          onPress={onApplyForAll}
          className='flex w-full cursor-pointer items-center justify-center rounded-lg border border-(--border-neutral-light) bg-transparent px-3 py-1.75 t12-bold text-(--content-neutral-strong) transition-colors outline-none hover:bg-(--background-neutral-light) data-pressed:bg-(--background-neutral-light) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)'
        >
          Apply for all mockups
        </RACButton>
      )}
    </section>
  );
}
