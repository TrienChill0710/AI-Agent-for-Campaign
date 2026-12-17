'use client';

import type Konva from 'konva';
import { useEffect, useMemo, useRef } from 'react';
import { Group, Image as KonvaImage, Layer, Stage } from 'react-konva';
import useImage from 'use-image';
import { TransformerManager } from '@/components/mockup/editor/overlays/TransformerManager';
import { CAMPAIGN_CANVAS_SIZE, campaignArtworkNodeId } from '@/constants/campaign.constants';
import { useCampaignArtworkToolbarAnchor } from '@/hooks/campaign/useCampaignArtworkToolbarAnchor';
import { useCanvasViewport } from '@/hooks/editor/useCanvasViewport';
import { useHideToolbarDuringTransform } from '@/hooks/editor/useHideToolbarDuringTransform';
import { transformLayoutChunk } from '@makeit-pod/core/mockup/transform/transformLayoutKey';
import type { MockupImageTransform } from '@makeit-pod/core/mockup/model/mockup';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';
import { type CampaignSlotArtwork, slotArtworkOf } from '@/lib/campaign/campaignSlotPages';
import {
  type CampaignSlotArea,
  computeCampaignMockupLayout,
} from '@/lib/campaign/campaignSlotAreas';
import CampaignPrintAreaNode from './CampaignPrintAreaNode';

const NO_MULTI_SELECT: string[] = [];
const STAGE_BLEED = 30;

interface CampaignArtworkCanvasProps {
  mockupUrl: string | undefined;
  artworkImage: HTMLImageElement | undefined;
  slotArtworkImages: CampaignSlotArtwork<HTMLImageElement>;
  slots: CampaignSlotArea[];
  imageTransform?: MockupImageTransform | null;
  transforms: Record<string, CampaignArtworkTransform | undefined>;
  activeSlotKey: string | null;
  lockAspectRatio: boolean;
  toolbarRef?: React.RefObject<HTMLDivElement | null>;
  onSelectSlot: (slotKey: string) => void;
  onDeselect: () => void;
  onTransformChange: (slotKey: string, next: CampaignArtworkTransform) => void;
  onSlotRendered?: (slotKey: string, isRendered: boolean) => void;
  onPainted?: () => void;
}

export default function CampaignArtworkCanvas({
  mockupUrl,
  artworkImage,
  slotArtworkImages,
  slots,
  imageTransform,
  transforms,
  activeSlotKey,
  lockAspectRatio,
  toolbarRef,
  onSelectSlot,
  onDeselect,
  onTransformChange,
  onSlotRendered,
  onPainted,
}: CampaignArtworkCanvasProps) {
  const stageRef = useRef<Konva.Stage>(null);
  const [mockupImage] = useImage(mockupUrl ?? '', 'anonymous');

  const { containerRef, scale, anchorPad, stageWidth, stageHeight } = useCanvasViewport({
    width: CAMPAIGN_CANVAS_SIZE,
    height: CAMPAIGN_CANVAS_SIZE,
  });

  const layout = useMemo(
    () =>
      computeCampaignMockupLayout(
        imageTransform ? { imageTransform } : undefined,
        mockupImage ? { width: mockupImage.naturalWidth, height: mockupImage.naturalHeight } : null,
      ),
    [imageTransform, mockupImage],
  );

  useEffect(() => {
    if (!mockupImage || !onPainted) return;
    const frame = requestAnimationFrame(onPainted);
    return () => cancelAnimationFrame(frame);
  }, [mockupImage, onPainted]);

  const activeTransform = activeSlotKey ? transforms[activeSlotKey] : undefined;

  const transformLayoutKey = activeTransform
    ? `${activeSlotKey}|${transformLayoutChunk(activeTransform)}`
    : '';

  const selectedNodeId =
    activeSlotKey && activeTransform ? campaignArtworkNodeId(activeSlotKey) : null;

  useCampaignArtworkToolbarAnchor({
    stageRef,
    toolbarRef,
    nodeId: selectedNodeId,
    scale,
    layoutKey: transformLayoutKey,
  });

  useHideToolbarDuringTransform({
    stageRef,
    toolbarRef,
    nodeId: selectedNodeId,
    layoutKey: transformLayoutKey,
  });

  const handleStagePointerDown = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (event.target === event.target.getStage()) onDeselect();
  };

  const blendingMode = imageTransform?.blendingMode ?? 'normal';
  const compositeOperation =
    blendingMode === 'normal' ? 'source-over' : (blendingMode as GlobalCompositeOperation);

  return (
    <div ref={containerRef} className='relative h-full w-full'>
      <div
        className='absolute'
        style={{ inset: -anchorPad, clipPath: `inset(${anchorPad - STAGE_BLEED}px)` }}
      >
        <Stage
          ref={stageRef}
          width={stageWidth}
          height={stageHeight}
          scaleX={scale}
          scaleY={scale}
          x={anchorPad}
          y={anchorPad}
          onMouseDown={handleStagePointerDown}
          onTouchStart={handleStagePointerDown}
        >
          <Layer
            clipX={0}
            clipY={0}
            clipWidth={CAMPAIGN_CANVAS_SIZE}
            clipHeight={CAMPAIGN_CANVAS_SIZE}
          >
            {mockupImage && (
              <Group
                x={layout.frame.x}
                y={layout.frame.y}
                rotation={imageTransform?.rotation ?? 0}
                opacity={(imageTransform?.opacity ?? 100) / 100}
                listening={false}
              >
                <KonvaImage
                  image={mockupImage}
                  x={layout.image.x}
                  y={layout.image.y}
                  width={layout.image.width}
                  height={layout.image.height}
                  crop={layout.image.crop}
                  globalCompositeOperation={compositeOperation}
                  listening={false}
                />
              </Group>
            )}

            {slots.map((slot) => (
              <CampaignPrintAreaNode
                key={slot.key}
                slotKey={slot.key}
                nodeId={campaignArtworkNodeId(slot.key)}
                printArea={slot.printArea}
                area={slot.area}
                artworkImage={slotArtworkOf(slotArtworkImages, slot.key, artworkImage) ?? undefined}
                transform={transforms[slot.key] ?? null}
                isActive={slot.key === activeSlotKey}
                lockAspectRatio={lockAspectRatio}
                onSelect={onSelectSlot}
                onTransformChange={onTransformChange}
                onRendered={onSlotRendered}
              />
            ))}
          </Layer>

          <Layer>
            <TransformerManager
              selectedId={selectedNodeId}
              stageRef={stageRef}
              overlayResize
              multiSelectIds={NO_MULTI_SELECT}
              transformLayoutKey={transformLayoutKey}
            />
          </Layer>
        </Stage>
      </div>
    </div>
  );
}
