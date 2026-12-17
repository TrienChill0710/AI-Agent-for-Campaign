'use client';

import { create } from 'zustand';
import type { PreviewRegion } from '../parts/ReferencePreview';
import { type ProtoLayer, sampleLayers } from './doc';

/** Canvas and Layer panel signals that follow the chat (see the spec's effect table). */
export interface Effects {
  /** Gradient border running around what the agent works on. */
  working: string[];
  /** Layer panel rows with a running border. */
  rowShimmer: string[];
  /** Image with a light sweeping down it. */
  scanning: string | null;
  /** Numbered text regions on a source image, mirroring the chat's Reference preview. */
  regions: { layer: string; regions: PreviewRegion[]; active?: number | 'all' } | null;
  /** Dashed outline (a Source option under the pointer). */
  dashed: string | null;
  /** Skeleton rows at the top of the Layer panel, where new layers will go. */
  skeletonRows: number;
  /** Rows whose name is a skeleton bar while renaming. */
  nameSkeleton: string[];
  /** Ghost names after the current names (a preview, not renamed yet). */
  ghosts: Record<string, { name: string; duplicate?: boolean; loading?: boolean }>;
  /** Rows lit to show a scope. */
  glow: string[];
  /** One layer lit from the chat, the canvas or the panel (Linked highlight). */
  linked: string | null;
  /** New or updated layers: shimmer border for `ms`. */
  fresh: Record<string, number>;
  /** Rows whose background pulses once. */
  pulse: string[];
  /** Rows shaking once (locked). */
  blocked: string[];
  /** Region the agent couldn't read, outlined in warning colour for a moment. */
  unread: { layer: string; region: PreviewRegion } | null;
  /** The panel shows checkboxes: pick layers for "Rename layers". */
  selectionMode: boolean;
}

const NO_EFFECTS: Effects = {
  working: [],
  rowShimmer: [],
  scanning: null,
  regions: null,
  dashed: null,
  skeletonRows: 0,
  nameSkeleton: [],
  ghosts: {},
  glow: [],
  linked: null,
  fresh: {},
  pulse: [],
  blocked: [],
  unread: null,
  selectionMode: false,
};

export interface InlineRename {
  id: string;
  draft: string;
  open: boolean;
  loading: boolean;
  round: number;
  /** Suggestion under the pointer: shown as a ghost name. */
  hovered?: string;
}

export interface ProtoState {
  layers: ProtoLayer[];
  selection: string[];
  panelOpen: boolean;
  panelTab: 'layers' | 'text';
  /** The Layers tab has news (renamed while the panel was closed). */
  panelDot: boolean;
  /** Row to scroll into view (changes each time). */
  scrollTo: { id: string; at: number } | null;
  inline: InlineRename | null;
  fx: Effects;
  setSelection: (ids: string[]) => void;
  setFx: (change: Partial<Effects> | ((fx: Effects) => Partial<Effects>)) => void;
  clearWork: () => void;
  update: (id: string, change: Partial<ProtoLayer>) => void;
  addLayer: (layer: ProtoLayer) => void;
  setPanel: (open: boolean, tab?: 'layers' | 'text') => void;
  scroll: (id: string) => void;
  setInline: (inline: InlineRename | null) => void;
  reset: () => void;
}

export const useProto = create<ProtoState>((set) => ({
  layers: sampleLayers(),
  selection: [],
  panelOpen: true,
  panelTab: 'layers',
  panelDot: false,
  scrollTo: null,
  inline: null,
  fx: NO_EFFECTS,
  setSelection: (selection) => set({ selection }),
  setFx: (change) =>
    set((state) => ({
      fx: { ...state.fx, ...(typeof change === 'function' ? change(state.fx) : change) },
    })),
  clearWork: () =>
    set((state) => ({
      fx: {
        ...state.fx,
        working: [],
        rowShimmer: [],
        scanning: null,
        skeletonRows: 0,
        nameSkeleton: [],
      },
    })),
  update: (id, change) =>
    set((state) => ({
      layers: state.layers.map((item) => (item.id === id ? { ...item, ...change } : item)),
    })),
  addLayer: (layer) => set((state) => ({ layers: [...state.layers, layer] })),
  setPanel: (panelOpen, tab) =>
    set((state) => ({
      panelOpen,
      panelTab: tab ?? state.panelTab,
      panelDot: panelOpen && (tab ?? state.panelTab) === 'layers' ? false : state.panelDot,
    })),
  scroll: (id) => set({ scrollTo: { id, at: Date.now() } }),
  setInline: (inline) => set({ inline }),
  reset: () =>
    set({
      layers: sampleLayers(),
      selection: [],
      panelOpen: true,
      panelTab: 'layers',
      panelDot: false,
      inline: null,
      fx: NO_EFFECTS,
    }),
}));

/** Shimmer border lengths (ms). */
export const FRESH_MS = 1200;
export const FRESH_LONG_MS = 2000;
