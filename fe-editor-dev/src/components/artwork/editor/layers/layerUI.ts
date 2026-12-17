import type { ComponentType, SVGProps } from 'react';
import type { BUILTIN_LAYERS } from '@makeit-pod/core/artwork/layers/layerSet';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { LayerSet } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import type { BakedContentResult } from '@/lib/artwork/bakedContentCache';
import type { ArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import type { FloatingToolbarAnchor } from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import type { SelectionRect } from '@/utils/artworkEditor.util';

/** What the floating toolbar of a selected layer gets from the canvas chrome. */
export interface LayerToolbarProps<Layer> {
  layer: Layer;
  activeLayoutId: string;
  primarySelectedLayerId: string | null;
  anchor: FloatingToolbarAnchor;
  onDelete: () => void;
  onCopy: () => void;
  onPaste: () => void;
  canPaste: boolean;
  onDuplicate: () => void;
  reorderLayer: (
    layoutId: string,
    layerId: string,
    position: 'front' | 'forward' | 'backward' | 'back',
  ) => void;
  isSharedLayer?: boolean;
  /** None = the layer cannot become a shared layer where it sits. */
  onCreateShareLayer?: () => void;
  onDetachShareLayer?: () => void;
  /** Rect of the layer on the canvas; a toolbar pinned to the viewport edge flips below it. */
  selectionBounds?: SelectionRect | null;
}

/** A kind's own insert panel, opened from the Element menu in place of inserting at once. */
export interface ElementInsertPanelProps {
  /** Inserts one layer of the kind, as a click on its Element card does without a panel. */
  onAdd: (template?: string) => void;
  onClose: () => void;
}

/** Where a layer added from a menu goes, in board units. */
export interface LayerInsertPlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The editor half of a layer kind: how it is drawn, edited, listed and inserted. Core's
 * definition (in `artworkLayerSet`) is the data half; both are keyed by the same kind.
 */
export interface ArtworkLayerUI<K extends keyof ArtworkLayerKindMap> {
  kind: K;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /**
   * The icon beside the layer's name in the Layers panel, drawn in a `box` × `box` view box;
   * `icon` when omitted. Built-in kinds keep theirs in `layerTypeIcons`.
   */
  listIcon?: { Icon: ComponentType<SVGProps<SVGSVGElement>>; box: number };
  /**
   * The Layers panel thumbnail, drawn from the kind's baked content: `content` is what it
   * depends on (a change re-bakes it), `load` bakes it. None = the kind shows its icon.
   */
  thumbnail?: {
    content(layer: ArtworkLayerKindMap[K]): object;
    load(layer: ArtworkLayerKindMap[K]): Promise<BakedContentResult>;
  };
  CanvasItem: ComponentType<CanvasItemProps<ArtworkLayerKindMap[K]>>;
  /** Reads the selected layer itself; none = the kind has no property panel. */
  PropertyPanel?: ComponentType;
  /** Floating toolbar above the layer when it is selected alone; none = no toolbar. */
  Toolbar?: ComponentType<LayerToolbarProps<ArtworkLayerKindMap[K]>>;
  /**
   * What the seller sees while Personalize mode is on a layer of this kind; none = no buyer
   * preview. Whether a layer is personalizable is the kind's definition (`personalization`).
   */
  personalize?: {
    /** The buyer preview beside the board. */
    BuyerPreview: ComponentType<{ mode: ArtworkPersonalizeMode }>;
    /** The line from the layer to the preview; `PersonalizeConnector` when omitted. */
    Connector?: ComponentType<{ layerId: string }>;
    /** The 14 px picture beside the layer's name in the Layer switcher; the kind icon when omitted. */
    SwitcherIcon?: ComponentType<{ layer: ArtworkLayerKindMap[K] }>;
  };
  /** None = the kind is not offered in the add-layer menus. */
  insert?: {
    group: 'element';
    /** Place in the Element menu, lowest first; kinds without one come last. */
    order?: number;
    /** The card's name in the Element menu; `label` when omitted. */
    menuLabel?: string;
    card: { bgColor: string; iconBgColor: string; textColor: string; illustration?: string };
    /** Warms what the kind needs to draw (data, fonts) when its menu opens. */
    preload?(): void;
    /** None = the Element card inserts the layer right away. */
    panel?: ComponentType<ElementInsertPanelProps>;
    /** `template` is the id a kind's panel passed to `onAdd`; kinds without templates ignore it. */
    create(
      board: ArtworkLayoutItem,
      placement: LayerInsertPlacement,
      template?: string,
    ): ArtworkLayerKindMap[K];
    createGroup?(placement: LayerInsertPlacement, template?: string): ArtworkObjectLayer | null;
  };
}

export type LayerUIByKind = { [K in keyof ArtworkLayerKindMap]: ArtworkLayerUI<K> };

/** The kinds core ships (`BUILTIN_LAYERS`), whose UI `BUILTIN_LAYER_UI` provides. */
export type BuiltinLayerKind = Exclude<keyof typeof BUILTIN_LAYERS, 'layout'>;

/** UI for the built-in kinds only; a plugin kind's UI comes from its plugin. */
export type BuiltinLayerUIByKind = { [K in BuiltinLayerKind]: ArtworkLayerUI<K> };

/**
 * Checks a UI set against the layer set it draws: one UI per content kind, under its own
 * kind. Throws at startup rather than leaving a kind that cannot be drawn or edited.
 */
export function createLayerUISet(layerSet: LayerSet, uiByKind: LayerUIByKind): LayerUIByKind {
  const kinds = new Set<string>(
    layerSet.definitions.map((definition) => definition.kind).filter((kind) => kind !== 'layout'),
  );
  for (const [key, ui] of Object.entries(uiByKind)) {
    if (ui.kind !== key) throw new Error(`Layer UI under "${key}" is for kind "${ui.kind}"`);
    if (!kinds.has(key)) throw new Error(`Layer UI "${key}" has no kind in the layer set`);
  }
  for (const kind of kinds) {
    if (!(kind in uiByKind)) throw new Error(`Layer kind "${kind}" has no UI`);
  }
  return uiByKind;
}
