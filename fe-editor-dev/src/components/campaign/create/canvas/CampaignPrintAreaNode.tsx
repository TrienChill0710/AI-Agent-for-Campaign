'use client';

import type Konva from 'konva';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Group, Line, Rect } from 'react-konva';
import type {
  CampaignArtworkBounds,
  CampaignArtworkTransform,
} from '@makeit-pod/core/placement/model/placement';
import { CAMPAIGN_ARTWORK_MIN_SIZE } from '@makeit-pod/core/placement/model/defaults';
import {
  CAMPAIGN_ARTWORK_GUIDE_COLOR,
  CAMPAIGN_PRINT_AREA_DASH,
  CAMPAIGN_PRINT_AREA_STROKE,
  CAMPAIGN_PRINT_AREA_STROKE_INACTIVE,
} from '@/constants/campaign.constants';
import { useCampaignArtworkEffect } from '@/hooks/campaign/useCampaignArtworkEffect';
import type { PlacementGuide as GuideLine } from '@makeit-pod/core/placement/model/placement';
import { computeArtworkSnap } from '@makeit-pod/core/placement/artworkPlacement';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import type { Rect as BoxRect } from '@makeit-pod/core/shared/geometry/bounds';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import type { CampaignPrintArea } from '@/types/campaign.types';
import CampaignArtworkNode from './CampaignArtworkNode';

const signOf = (value: number) => (value < 0 ? -1 : 1);
const ROTATION_EPSILON = 0.01;

function readNodeTransform(
  node: Konva.Rect,
  baseScaleX: number,
  baseScaleY: number,
): CampaignArtworkTransform {
  const sx = node.scaleX();
  const sy = node.scaleY();
  const rotation = node.rotation();
  const rad = (rotation * Math.PI) / 180;
  const offsetX = Math.min(0, node.width() * sx);
  const offsetY = Math.min(0, node.height() * sy);

  return {
    x: node.x() + offsetX * Math.cos(rad) - offsetY * Math.sin(rad),
    y: node.y() + offsetX * Math.sin(rad) + offsetY * Math.cos(rad),
    width: Math.max(CAMPAIGN_ARTWORK_MIN_SIZE, node.width() * Math.abs(sx)),
    height: Math.max(CAMPAIGN_ARTWORK_MIN_SIZE, node.height() * Math.abs(sy)),
    rotation,
    scaleX: baseScaleX * signOf(sx),
    scaleY: baseScaleY * signOf(sy),
  };
}

function writeNodeTransform(node: Konva.Rect, next: CampaignArtworkTransform) {
  const baseWidth = node.width();
  const baseHeight = node.height();
  const sx = signOf(node.scaleX()) * (baseWidth > 0 ? next.width / baseWidth : 1);
  const sy = signOf(node.scaleY()) * (baseHeight > 0 ? next.height / baseHeight : 1);
  const rad = (next.rotation * Math.PI) / 180;
  const offsetX = sx < 0 ? -next.width : 0;
  const offsetY = sy < 0 ? -next.height : 0;

  node.x(next.x - (offsetX * Math.cos(rad) - offsetY * Math.sin(rad)));
  node.y(next.y - (offsetX * Math.sin(rad) + offsetY * Math.cos(rad)));
  node.scaleX(sx);
  node.scaleY(sy);
  node.rotation(next.rotation);
}

function keepAspectRatio(
  next: CampaignArtworkTransform,
  start: CampaignArtworkTransform,
): CampaignArtworkTransform {
  const ratio = start.height > 0 ? start.width / start.height : 1;
  const widthDelta = Math.abs(next.width - start.width);
  const heightDelta = Math.abs(next.height - start.height);
  const rad = (next.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (widthDelta >= heightDelta) {
    const height = Math.max(CAMPAIGN_ARTWORK_MIN_SIZE, next.width / ratio);
    const shift = (next.height - height) / 2;
    return { ...next, height, x: next.x - shift * sin, y: next.y + shift * cos };
  }
  const width = Math.max(CAMPAIGN_ARTWORK_MIN_SIZE, next.height * ratio);
  const shift = (next.width - width) / 2;
  return { ...next, width, x: next.x + shift * cos, y: next.y + shift * sin };
}

const sameGuides = (a: GuideLine[], b: GuideLine[]) =>
  a.length === b.length &&
  a.every(
    (guide, index) =>
      guide.orientation === b[index].orientation && guide.position === b[index].position,
  );

interface CampaignPrintAreaNodeProps {
  slotKey: string;
  nodeId: string;
  printArea: CampaignPrintArea | null;
  area: BoxRect;
  artworkImage: HTMLImageElement | undefined;
  transform: CampaignArtworkTransform | null;
  isActive: boolean;
  lockAspectRatio: boolean;
  onSelect: (slotKey: string) => void;
  onTransformChange: (slotKey: string, next: CampaignArtworkTransform) => void;
  onRendered?: (slotKey: string, isRendered: boolean) => void;
}

export default function CampaignPrintAreaNode({
  slotKey,
  nodeId,
  printArea,
  area,
  artworkImage,
  transform,
  isActive,
  lockAspectRatio,
  onSelect,
  onTransformChange,
  onRendered,
}: CampaignPrintAreaNodeProps) {
  const rectRef = useRef<Konva.Rect>(null);
  const frameRef = useRef<number | null>(null);
  const startRef = useRef<CampaignArtworkTransform | null>(null);
  const [liveTransform, setLiveTransform] = useState<CampaignArtworkTransform | null>(null);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const bounds = useMemo<CampaignArtworkBounds>(
    () => ({ width: area.width, height: area.height }),
    [area.height, area.width],
  );

  useEffect(
    () => () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    },
    [],
  );

  const effectiveTransform = liveTransform ?? transform;
  const { mode, bitmap } = useCampaignArtworkEffect({
    printArea,
    artworkImage,
    transform: effectiveTransform,
  });

  const isRendered = mode === 'plain' || !!bitmap;
  useEffect(() => {
    onRendered?.(slotKey, isRendered);
  }, [isRendered, onRendered, slotKey]);
  useEffect(() => () => onRendered?.(slotKey, false), [onRendered, slotKey]);

  const updateGuides = useCallback((next: GuideLine[]) => {
    setGuides((prev) => (sameGuides(prev, next) ? prev : next));
  }, []);

  const scheduleLiveSync = useCallback(() => {
    if (frameRef.current != null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const node = rectRef.current;
      if (!node) return;

      setLiveTransform(readNodeTransform(node, transform?.scaleX ?? 1, transform?.scaleY ?? 1));
    });
  }, [transform?.scaleX, transform?.scaleY]);

  const constrainNode = useCallback(
    (node: Konva.Rect): CampaignArtworkTransform => {
      const next = readNodeTransform(node, transform?.scaleX ?? 1, transform?.scaleY ?? 1);
      const start = startRef.current ?? transform ?? next;
      const rotationChanged = Math.abs(next.rotation - start.rotation) > ROTATION_EPSILON;

      const candidate = !rotationChanged && lockAspectRatio ? keepAspectRatio(next, start) : next;

      if (candidate !== next) writeNodeTransform(node, candidate);
      return candidate;
    },
    [lockAspectRatio, transform],
  );

  const handleTransformStart = useCallback(() => {
    startRef.current = transform;
  }, [transform]);

  const handleTransform = useCallback(() => {
    const node = rectRef.current;
    if (!node) return;
    constrainNode(node);
    scheduleLiveSync();
  }, [constrainNode, scheduleLiveSync]);

  const dragBoundFunc = useCallback(
    (pos: Konva.Vector2d) => {
      const node = rectRef.current;
      const parent = node?.getParent();
      if (!node || !parent || !transform) return pos;

      const absolute = parent.getAbsoluteTransform().copy();
      const local = absolute.copy().invert().point(pos);
      const snap = computeArtworkSnap(
        {
          ...transform,
          x: local.x,
          y: local.y,
          width: node.width(),
          height: node.height(),
          rotation: node.rotation(),
        },
        bounds,
      );
      updateGuides(snap.guides);
      return absolute.point({ x: snap.x, y: snap.y });
    },
    [bounds, transform, updateGuides],
  );

  const commit = useCallback(() => {
    if (frameRef.current != null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    updateGuides([]);

    const node = rectRef.current;
    if (!node || !transform) return;

    const next = constrainNode(node);

    node.x(next.x);
    node.y(next.y);
    node.width(next.width);
    node.height(next.height);
    node.scaleX(1);
    node.scaleY(1);
    node.rotation(next.rotation);

    startRef.current = null;
    setLiveTransform(null);
    onTransformChange(slotKey, next);
  }, [constrainNode, onTransformChange, slotKey, transform, updateGuides]);

  const handleSelect = useCallback(() => onSelect(slotKey), [onSelect, slotKey]);

  const handlersRef = useRef({
    scheduleLiveSync,
    handleTransformStart,
    handleTransform,
    dragBoundFunc,
    commit,
  });
  handlersRef.current = {
    scheduleLiveSync,
    handleTransformStart,
    handleTransform,
    dragBoundFunc,
    commit,
  };
  const stableScheduleLiveSync = useCallback(() => handlersRef.current.scheduleLiveSync(), []);
  const stableTransformStart = useCallback(() => handlersRef.current.handleTransformStart(), []);
  const stableTransform = useCallback(() => handlersRef.current.handleTransform(), []);
  const stableDragBoundFunc = useCallback(
    (pos: Konva.Vector2d) => handlersRef.current.dragBoundFunc(pos),
    [],
  );
  const stableCommit = useCallback(() => handlersRef.current.commit(), []);

  const rotation = printArea ? effectiveSkewRotation(printArea) : 0;
  const scaleX = printArea?.scaleX ?? 1;
  const scaleY = printArea ? effectiveSkewScaleY(printArea) : 1;
  const skewX = skewDegToKonva(printArea?.skewX ?? 0);
  const skewY = skewDegToKonva(printArea?.skewY ?? 0);

  return (
    <>
      {printArea && transform && (
        <Rect
          x={area.x}
          y={area.y}
          width={area.width}
          height={area.height}
          rotation={rotation}
          scaleX={scaleX}
          scaleY={scaleY}
          skewX={skewX}
          skewY={skewY}
          stroke={isActive ? CAMPAIGN_PRINT_AREA_STROKE : CAMPAIGN_PRINT_AREA_STROKE_INACTIVE}
          strokeWidth={1}
          strokeScaleEnabled={false}
          dash={[...CAMPAIGN_PRINT_AREA_DASH]}
          listening={false}
        />
      )}

      {transform && effectiveTransform && (
        <Group
          x={area.x}
          y={area.y}
          rotation={rotation}
          scaleX={scaleX}
          scaleY={scaleY}
          skewX={skewX}
          skewY={skewY}
        >
          <Group
            clipX={0}
            clipY={0}
            clipWidth={area.width}
            clipHeight={area.height}
            listening={false}
          >
            <CampaignArtworkNode
              mode={mode}
              image={artworkImage}
              bitmap={bitmap}
              transform={effectiveTransform}
            />
          </Group>

          {guides.map((guide) => (
            <Line
              key={`${guide.orientation}-${guide.position}`}
              points={
                guide.orientation === 'v'
                  ? [guide.position, 0, guide.position, area.height]
                  : [0, guide.position, area.width, guide.position]
              }
              stroke={CAMPAIGN_ARTWORK_GUIDE_COLOR}
              strokeWidth={1}
              strokeScaleEnabled={false}
              listening={false}
            />
          ))}

          <Rect
            ref={rectRef}
            id={nodeId}
            name={nodeId}
            x={transform.x}
            y={transform.y}
            width={transform.width}
            height={transform.height}
            rotation={transform.rotation}
            fill='transparent'
            draggable={isActive}
            dragBoundFunc={stableDragBoundFunc}
            onMouseDown={handleSelect}
            onTouchStart={handleSelect}
            onDragMove={stableScheduleLiveSync}
            onDragEnd={stableCommit}
            onTransformStart={stableTransformStart}
            onTransform={stableTransform}
            onTransformEnd={stableCommit}
          />
        </Group>
      )}
    </>
  );
}
