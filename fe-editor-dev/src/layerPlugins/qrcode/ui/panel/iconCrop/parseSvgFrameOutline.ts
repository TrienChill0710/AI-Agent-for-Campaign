import { flattenPath } from '@makeit-pod/core/artwork/engines/path/flatten';
import { parseSvgPath } from '@makeit-pod/core/artwork/engines/path/parse';
import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import type { PathCommand } from '@makeit-pod/core/artwork/plugin/api';
import {
  circleShapePath,
  rectPath,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-path-primitives';
import { MAX_QR_ICON_FRAME_PATH_LENGTH } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-icon-crop-layout';
import { isUnitOutline } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-unit-path';

/** Why an SVG cannot be used as a frame; shown to the seller as is. */
export class SvgFrameError extends Error {}

const TOO_DETAILED = 'This SVG is too detailed to use as a frame. Try a simpler shape.';
const NO_SHAPE =
  'This SVG has no shape to use as a frame. Frames are read from path, rect, circle, ellipse and polygon shapes.';
/** A frame is one simple outline; past these an upload is refused before it can stall the tab. */
const MAX_SHAPES = 500;
const MAX_DEPTH = 32;

type Matrix = { a: number; b: number; c: number; d: number; e: number; f: number };
const IDENTITY: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

const num = (el: Element, name: string) => Number.parseFloat(el.getAttribute(name) ?? '0') || 0;

/** One shape element as path commands, in its own coordinates. */
function shapeCommands(el: Element): PathCommand[] {
  switch (el.tagName.toLowerCase()) {
    case 'path':
      return parseSvgPath(el.getAttribute('d') ?? '');
    case 'rect':
      return rectPath(num(el, 'x'), num(el, 'y'), num(el, 'width'), num(el, 'height'));
    case 'circle':
      return circleShapePath(num(el, 'cx'), num(el, 'cy'), num(el, 'r'));
    case 'ellipse': {
      // A unit circle stretched to the radii.
      const [rx, ry, cx, cy] = [num(el, 'rx'), num(el, 'ry'), num(el, 'cx'), num(el, 'cy')];
      return transform(circleShapePath(0, 0, 1), { a: rx, b: 0, c: 0, d: ry, e: cx, f: cy });
    }
    case 'polygon':
    case 'polyline': {
      const values = (el.getAttribute('points') ?? '')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      const d: PathCommand[] = [];
      for (let i = 0; i + 1 < values.length; i += 2) {
        d.push({ type: i === 0 ? 'M' : 'L', x: values[i], y: values[i + 1] });
      }
      if (d.length) d.push({ type: 'Z' });
      return d;
    }
    default:
      return [];
  }
}

function transform(path: PathCommand[], m: Matrix): PathCommand[] {
  const px = (x: number, y: number) => m.a * x + m.c * y + m.e;
  const py = (x: number, y: number) => m.b * x + m.d * y + m.f;
  return path.map((c) => {
    if (c.type === 'Z') return c;
    if (c.type === 'C') {
      return {
        type: 'C',
        x1: px(c.x1, c.y1),
        y1: py(c.x1, c.y1),
        x2: px(c.x2, c.y2),
        y2: py(c.x2, c.y2),
        x: px(c.x, c.y),
        y: py(c.x, c.y),
      };
    }
    if (c.type === 'Q') {
      return {
        type: 'Q',
        x1: px(c.x1, c.y1),
        y1: py(c.x1, c.y1),
        x: px(c.x, c.y),
        y: py(c.x, c.y),
      };
    }
    return { type: c.type, x: px(c.x, c.y), y: py(c.x, c.y) };
  });
}

/** The element's transform up to the SVG root (nested groups included), when the DOM gives it. */
function elementMatrix(el: Element): Matrix {
  const graphics = el as SVGGraphicsElement;
  const ctm = typeof graphics.getCTM === 'function' ? graphics.getCTM() : null;
  return ctm ?? IDENTITY;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const SHAPE_TAGS = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline']);
const GEOMETRY_ATTRIBUTES = [
  'd',
  'x',
  'y',
  'width',
  'height',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'points',
  'transform',
];

/**
 * A fresh SVG holding only the file's groups and shapes with their geometry attributes.
 * Nothing else of the upload (scripts, event handlers, images, links, styles) reaches the
 * page, which the off-screen layout needs.
 */
function geometryOnlySvg(source: Element): SVGSVGElement {
  let count = 0;
  const copy = (from: Element, to: Element, depth: number) => {
    if (depth > MAX_DEPTH) throw new SvgFrameError(TOO_DETAILED);
    for (const child of from.children) {
      const tag = child.tagName.toLowerCase();
      if (!SHAPE_TAGS.has(tag)) continue;
      if (++count > MAX_SHAPES) throw new SvgFrameError(TOO_DETAILED);
      const el = document.createElementNS(SVG_NS, tag);
      for (const name of GEOMETRY_ATTRIBUTES) {
        const value = child.getAttribute(name);
        if (value !== null) el.setAttribute(name, value);
      }
      to.appendChild(el);
      if (tag === 'g') copy(child, el, depth + 1);
    }
  };
  const svg = document.createElementNS(SVG_NS, 'svg');
  copy(source, svg, 0);
  return svg;
}

/**
 * Reads an SVG file's shapes (path, rect, circle, ellipse, polygon) into one outline, fitted
 * and centred in the unit box, as stored path data. A geometry-only copy is laid out off
 * screen so each shape's transform (its groups' too) is applied.
 */
export function parseSvgFrameOutline(svgText: string): string {
  // Entity declarations are never needed for an outline, and can expand without bound.
  if (/<!ENTITY/i.test(svgText)) throw new SvgFrameError('This file is not a valid SVG.');
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.tagName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    throw new SvgFrameError('This file is not a valid SVG.');
  }
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden';
  const svg = geometryOnlySvg(root);
  host.appendChild(svg);
  document.body.appendChild(host);
  try {
    const shapes = svg.querySelectorAll('path, rect, circle, ellipse, polygon, polyline');
    const outline: PathCommand[] = [];
    for (const el of shapes) {
      outline.push(...transform(shapeCommands(el), elementMatrix(el)));
    }
    return fitToUnitBox(outline);
  } catch (error) {
    if (error instanceof SvgFrameError) throw error;
    throw new SvgFrameError(NO_SHAPE);
  } finally {
    host.remove();
  }
}

function fitToUnitBox(outline: PathCommand[]): string {
  const points = flattenPath(outline, 8).flat();
  if (points.length < 3) throw new SvgFrameError(NO_SHAPE);
  // A loop, not Math.min(...xs): a spread of many points overflows the call stack.
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { x, y } of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new SvgFrameError(NO_SHAPE);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const side = Math.max(maxX - minX, maxY - minY);
  if (!Number.isFinite(side) || !(side > 0)) throw new SvgFrameError(NO_SHAPE);
  const s = 1 / side;
  const fitted = transform(outline, {
    a: s,
    b: 0,
    c: 0,
    d: s,
    e: ((side - (maxX - minX)) / 2) * s - minX * s,
    f: ((side - (maxY - minY)) / 2) * s - minY * s,
  });
  const data = toSvgPathData(fitted, 3);
  if (data.length > MAX_QR_ICON_FRAME_PATH_LENGTH) throw new SvgFrameError(TOO_DETAILED);
  // The same check a saved frame gets on load, so what is stored here reloads.
  if (!isUnitOutline(data)) throw new SvgFrameError(NO_SHAPE);
  return data;
}
