'use client';

import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import {
  BUYER_PREVIEW_FRAME_SELECTOR,
  BUYER_PREVIEW_MOVE_EVENT,
} from '@/constants/artworkPersonalize.constants';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type Rect = { x: number; y: number; width: number; height: number; radius: number };
type Geometry = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  flipped: boolean;
  covered: boolean;
  holes: Rect[];
};
type Targets = { stage: Konva.Stage; node: Konva.Node; preview: Element };

const QUIET_FRAMES_BEFORE_SLEEP = 12;
const CURVE_MIN_REACH = 80;
const CURVE_CROSS_REACH_RATIO = 0.35;
const CURVE_REACH_RATIO = 0.75;
const TURN_MIN_DX = 36;
const TURN_MAX_DX = 64;
const TURN_RISE_RATIO = 0.5;
const FLIP_MIN_GAP = 24;
const ARROW_LENGTH = 7;
const ARROW_HALF_WIDTH = 5;
const ARROW_LEAD = ARROW_LENGTH + 3;

export const BUYER_PREVIEW_SELECTOR = 'aside[aria-label="Buyer preview"]';
export const CONNECTOR_ANCHOR_ATTRIBUTE = 'data-connector-anchor';
const OCCLUDER_SELECTOR = '[data-panel], header .pointer-events-auto';
const NODE_WAKE_EVENTS =
  'dragmove xChange yChange offsetXChange offsetYChange rotationChange scaleXChange scaleYChange';

export interface PersonalizeConnectorOptions {
  /** Horizontal anchor on the layer frame as a 0..1 fraction of frame width (default 1 = right-middle). */
  anchorX?: number;
  /** Vertical anchor on the layer frame as a 0..1 fraction of frame height (default 0.5 = middle). */
  anchorY?: number;
  /** Vertical offset from the buyer preview panel's top where the line lands when the panel has no `data-connector-anchor` element. */
  previewAnchorOffsetY?: number;
  /** CSS selector of the buyer preview panel to connect to. */
  previewSelector?: string;
}

function resolveTargets(
  layerId: string,
  previewSelector: string,
  cached: Targets | null,
): Targets | null {
  if (cached && cached.node.getStage() === cached.stage && cached.preview.isConnected) {
    return cached;
  }
  const stage = Konva.stages[0];
  if (!stage) return null;
  const node = stage.findOne<Konva.Node>(`#${layerId}`);
  if (!node) return null;
  const preview = document.querySelector(previewSelector);
  if (!preview) return null;
  return { stage, node, preview };
}

const radiusCache = new WeakMap<Element, number>();

function resolveRadius(element: Element): number {
  const cached = radiusCache.get(element);
  if (cached !== undefined) return cached;
  const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
  radiusCache.set(element, radius);
  return radius;
}

function toRect(element: Element): Rect {
  const { left, top, width, height } = element.getBoundingClientRect();
  const layoutWidth = element instanceof HTMLElement ? element.offsetWidth : 0;
  const scale = layoutWidth > 0 ? width / layoutWidth : 1;
  return {
    x: Math.round(left),
    y: Math.round(top),
    width: Math.round(width),
    height: Math.round(height),
    radius: resolveRadius(element) * scale,
  };
}

function applyHole(node: SVGRectElement, hole: Rect): void {
  node.setAttribute('x', String(hole.x));
  node.setAttribute('y', String(hole.y));
  node.setAttribute('width', String(hole.width));
  node.setAttribute('height', String(hole.height));
  node.setAttribute('rx', String(hole.radius));
}

function measureHoles(previewSelector: string): Rect[] {
  return Array.from(document.querySelectorAll(`${OCCLUDER_SELECTOR}, ${previewSelector}`))
    .filter(
      (element) =>
        element.matches(previewSelector) || !element.closest(BUYER_PREVIEW_FRAME_SELECTOR),
    )
    .map(toRect);
}

function isCovered(x: number, y: number, holes: Rect[]): boolean {
  return holes.some(
    (hole) => x >= hole.x && x <= hole.x + hole.width && y >= hole.y && y <= hole.y + hole.height,
  );
}

function measure(
  { stage, node, preview }: Targets,
  {
    anchorX,
    anchorY,
    previewAnchorOffsetY,
    previewSelector,
  }: Required<PersonalizeConnectorOptions>,
): Geometry {
  const frameWidth = node.offsetX() * 2;
  const frameHeight = node.offsetY() * 2;
  const transform = node.getAbsoluteTransform();
  const container = stage.container().getBoundingClientRect();
  const panel = preview.getBoundingClientRect();
  const anchor = preview.querySelector(`[${CONNECTOR_ANCHOR_ATTRIBUTE}]`)?.getBoundingClientRect();
  const holes = measureHoles(previewSelector);

  const toScreen = (fractionX: number) => {
    const point = transform.point({ x: frameWidth * fractionX, y: frameHeight * anchorY });
    return { x: Math.round(container.left + point.x), y: Math.round(container.top + point.y) };
  };

  const x2 = Math.round(panel.left);
  let start = toScreen(anchorX);
  let flipped = false;
  let covered = false;
  const blocked = isCovered(start.x, start.y, holes);
  if (blocked || x2 - start.x < FLIP_MIN_GAP) {
    const mirrored = toScreen(1 - anchorX);
    if (!isCovered(mirrored.x, mirrored.y, holes)) {
      start = mirrored;
      flipped = true;
    } else if (blocked) {
      covered = true;
    }
  }

  return {
    x1: start.x,
    y1: start.y,
    x2,
    y2: Math.round(anchor ? anchor.top + anchor.height / 2 : panel.top + previewAnchorOffsetY),
    flipped,
    covered,
    holes,
  };
}

function resolvePath({ x1, y1, x2, y2, flipped }: Geometry): { line: string; arrow: string } {
  const endX = x2 - ARROW_LEAD;
  const dx = endX - x1;
  const dy = y2 - y1;
  let curve: string;

  if (flipped) {
    const reach = Math.max(CURVE_MIN_REACH, dx * 0.25, Math.abs(dy) * CURVE_CROSS_REACH_RATIO);
    curve = `C ${x1 - reach} ${y1}, ${endX - reach} ${y2}, ${endX} ${y2}`;
  } else {
    const span = Math.max(dx, 0);
    const level = Math.min(Math.max((span - TURN_MIN_DX) / (TURN_MAX_DX - TURN_MIN_DX), 0), 1);
    const turn = 1 - level;
    const startReach = span * CURVE_REACH_RATIO * level;
    const startRise = dy * TURN_RISE_RATIO * turn;
    const endReach = span * (CURVE_REACH_RATIO + (1 - CURVE_REACH_RATIO) * turn);
    curve = `C ${x1 + startReach} ${y1 + startRise}, ${endX - endReach} ${y2}, ${endX} ${y2}`;
  }

  const back = x2 - ARROW_LENGTH;
  const arrow = `M ${back} ${y2 - ARROW_HALF_WIDTH} L ${x2} ${y2} L ${back} ${y2 + ARROW_HALF_WIDTH}`;
  return { line: `M ${x1} ${y1} ${curve} L ${x2} ${y2}`, arrow };
}

function isSameRects(a: Rect[], b: Rect[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every(
    (r, i) =>
      r.x === b[i].x &&
      r.y === b[i].y &&
      r.width === b[i].width &&
      r.height === b[i].height &&
      r.radius === b[i].radius,
  );
}

function isSame(a: Geometry | null, b: Geometry | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.x1 === b.x1 &&
    a.y1 === b.y1 &&
    a.x2 === b.x2 &&
    a.y2 === b.y2 &&
    a.flipped === b.flipped &&
    a.covered === b.covered &&
    isSameRects(a.holes, b.holes)
  );
}

/** Drives the connector line from a Konva layer node to the buyer preview panel. */
export function usePersonalizeConnector(
  layerId: string,
  {
    anchorX = 1,
    anchorY = 0.5,
    previewAnchorOffsetY = 28,
    previewSelector = BUYER_PREVIEW_SELECTOR,
  }: PersonalizeConnectorOptions = {},
): {
  pathRef: React.RefObject<SVGPathElement | null>;
  flowRef: React.RefObject<SVGPathElement | null>;
  startRef: React.RefObject<SVGCircleElement | null>;
  arrowRef: React.RefObject<SVGPathElement | null>;
  holeCount: number;
  setHoleNode: (index: number, node: SVGRectElement | null) => void;
  visible: boolean;
} {
  const pathRef = useRef<SVGPathElement>(null);
  const flowRef = useRef<SVGPathElement>(null);
  const startRef = useRef<SVGCircleElement>(null);
  const arrowRef = useRef<SVGPathElement>(null);
  const holesRef = useRef<Rect[]>([]);
  const holeNodesRef = useRef<(SVGRectElement | null)[]>([]);
  const [visible, setVisible] = useState(false);
  const [holeCount, setHoleCount] = useState(0);

  const setHoleNode = useCallback((index: number, node: SVGRectElement | null) => {
    holeNodesRef.current[index] = node;
    const hole = holesRef.current[index];
    if (node && hole) applyHole(node, hole);
  }, []);

  useEffect(() => {
    const options = { anchorX, anchorY, previewAnchorOffsetY, previewSelector };
    let targets: Targets | null = null;
    let observed: Targets | null = null;
    let observedNode: Konva.Node | null = null;
    let last: Geometry | null = null;
    let shown = false;
    let frame = 0;
    let quietFrames = 0;
    let sleeping = false;

    const paint = (geometry: Geometry) => {
      const { line, arrow } = geometry.covered ? { line: '', arrow: '' } : resolvePath(geometry);
      pathRef.current?.setAttribute('d', line);
      flowRef.current?.setAttribute('d', line);
      arrowRef.current?.setAttribute('d', arrow);
      startRef.current?.setAttribute('visibility', geometry.covered ? 'hidden' : 'visible');
      startRef.current?.setAttribute('cx', String(geometry.x1));
      startRef.current?.setAttribute('cy', String(geometry.y1));
      holesRef.current = geometry.holes;
      geometry.holes.forEach((hole, index) => {
        const node = holeNodesRef.current[index];
        if (node) applyHole(node, hole);
      });
      setHoleCount(geometry.holes.length);
    };

    const tick = () => {
      targets = resolveTargets(layerId, previewSelector, targets);
      if (targets && targets !== observed) {
        observedNode?.off(NODE_WAKE_EVENTS, wake);
        observer.disconnect();
        observer.observe(targets.stage.container());
        observer.observe(targets.preview);
        observed = targets;
        observedNode = targets.node;
        observedNode.on(NODE_WAKE_EVENTS, wake);
      }

      const next = targets ? measure(targets, options) : null;
      if (isSame(last, next)) {
        quietFrames++;
      } else {
        quietFrames = 0;
        if (next) paint(next);
        last = next;
        if (shown !== (next !== null)) {
          shown = next !== null;
          setVisible(shown);
        }
      }

      if (quietFrames >= QUIET_FRAMES_BEFORE_SLEEP) {
        sleeping = true;
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      quietFrames = 0;
      if (!sleeping) return;
      sleeping = false;
      frame = requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(wake);
    const domObserver = new MutationObserver(wake);
    domObserver.observe(document.body, { childList: true, subtree: true });
    const unsubscribe = useArtworkEditorStore.subscribe((state, previous) => {
      if (
        state.camera !== previous.camera ||
        state.layoutItems !== previous.layoutItems ||
        state.buyerPreviewOrigin !== previous.buyerPreviewOrigin
      ) {
        wake();
      }
    });
    window.addEventListener('resize', wake);
    window.addEventListener('scroll', wake, true);
    window.addEventListener(BUYER_PREVIEW_MOVE_EVENT, wake);
    frame = requestAnimationFrame(tick);

    return () => {
      observedNode?.off(NODE_WAKE_EVENTS, wake);
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      domObserver.disconnect();
      unsubscribe();
      window.removeEventListener('resize', wake);
      window.removeEventListener('scroll', wake, true);
      window.removeEventListener(BUYER_PREVIEW_MOVE_EVENT, wake);
    };
  }, [layerId, anchorX, anchorY, previewAnchorOffsetY, previewSelector]);

  return { pathRef, flowRef, startRef, arrowRef, holeCount, setHoleNode, visible };
}
