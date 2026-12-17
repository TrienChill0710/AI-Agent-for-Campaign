/**
 * The prototype's sample artwork: one layout (1080 × 1350) with the layers the
 * Setup text and Rename scenarios talk about. Positions are artboard pixels.
 */
export type LayerKind = 'text' | 'image' | 'frame' | 'vector' | 'group' | 'rect' | 'ellipse';

export interface ProtoLayer {
  id: string;
  name: string;
  /** The default name it had in the sample, so a scenario can find it after renames. */
  original: string;
  kind: LayerKind;
  x: number;
  y: number;
  w: number;
  h: number;
  locked?: boolean;
  src?: string;
  text?: string;
  font?: string;
  /** Font size as shown in the editor's Text panel. */
  size?: number;
  /** Size drawn on the artboard, when it must match a reference exactly. */
  px?: number;
  align?: 'left' | 'center';
  /** Line drawn exactly as in a reference image (artboard units, relative to the layer). */
  draw?: {
    family: string;
    weight: number;
    size: number;
    x: number;
    baseline: number;
    anchor?: 'start' | 'middle';
  };
  /** Bumped when the content changes, so it can crossfade. */
  version?: number;
}

export const ARTBOARD = { name: 'Layout #1', width: 1080, height: 1350 };

const layer = (layer: Omit<ProtoLayer, 'original'>): ProtoLayer => ({
  ...layer,
  original: layer.name,
});

/** Bottom → top (the Layer panel lists them top → bottom). */
export function sampleLayers(): ProtoLayer[] {
  return [
    layer({ id: 'background', name: 'Background', kind: 'rect', x: 0, y: 0, w: 1080, h: 1350 }),
    // A frame: drawn behind its contents, listed above them in the panel.
    layer({ id: 'layout', name: 'Layout', kind: 'frame', x: 60, y: 540, w: 960, h: 480 }),
    layer({ id: 'ellipse', name: 'Ellipse', kind: 'ellipse', x: 930, y: 1210, w: 90, h: 90 }),
    layer({
      id: 'group-7',
      name: 'Group 7',
      kind: 'group',
      x: 820,
      y: 900,
      w: 180,
      h: 90,
      locked: true,
    }),
    layer({
      id: 'vector-2',
      name: 'Vector 2',
      kind: 'vector',
      x: 100,
      y: 930,
      w: 620,
      h: 50,
      locked: true,
    }),
    layer({ id: 'vector', name: 'Vector', kind: 'vector', x: 800, y: 600, w: 200, h: 200 }),
    layer({
      id: 'image-2',
      name: 'Image 2',
      kind: 'image',
      x: 440,
      y: 580,
      w: 320,
      h: 320,
      src: '/fiora/samples/cat-sleeping.svg',
    }),
    layer({
      id: 'image-1',
      name: 'Image 1',
      kind: 'image',
      x: 90,
      y: 580,
      w: 320,
      h: 320,
      src: '/fiora/samples/cat-portrait.svg',
    }),
    layer({
      id: 'sunset',
      name: 'sunset-photo.jpg',
      kind: 'image',
      x: 720,
      y: 290,
      w: 300,
      h: 200,
      src: '/fiora/samples/sunset-photo.svg',
    }),
    layer({
      id: 'flyer',
      name: 'flyer-scan.jpg',
      kind: 'image',
      x: 720,
      y: 60,
      w: 300,
      h: 166,
      src: '/fiora/samples/flyer-scan.svg',
    }),
    layer({
      id: 'poster',
      name: 'poster-ref.png',
      kind: 'image',
      x: 60,
      y: 60,
      w: 616,
      h: 340,
      src: '/fiora/samples/poster-ref.svg',
    }),
    layer({
      id: 'headline',
      name: 'Headline',
      kind: 'text',
      x: 60,
      y: 1080,
      w: 720,
      h: 110,
      text: 'Your headline',
      font: 'Inter',
      size: 32,
    }),
  ];
}

/** Artboard box of `region` (in % of `image`). */
export function regionBox(
  image: Pick<ProtoLayer, 'x' | 'y' | 'w' | 'h'>,
  region: { x: number; y: number; width: number; height: number },
) {
  return {
    x: image.x + (image.w * region.x) / 100,
    y: image.y + (image.h * region.y) / 100,
    w: (image.w * region.width) / 100,
    h: (image.h * region.height) / 100,
  };
}

/** Matches a name a scenario uses (current or default name) to a layer. */
export function findByName(layers: ProtoLayer[], name: string) {
  return layers.find((item) => item.name === name) ?? layers.find((item) => item.original === name);
}

/** Layer panel order (top → bottom): z-order reversed, with the frame above its contents. */
export function panelRows(layers: ProtoLayer[]) {
  const rows = [...layers].reverse();
  const frame = rows.findIndex((item) => item.kind === 'frame');
  if (frame === -1) return rows;
  const [layout] = rows.splice(frame, 1);
  const first = rows.findIndex((item) => item.id === 'image-1');
  rows.splice(first === -1 ? rows.length - 1 : first, 0, layout);
  return rows;
}
