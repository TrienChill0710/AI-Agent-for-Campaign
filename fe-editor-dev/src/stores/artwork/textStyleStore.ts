import { create } from 'zustand';
import type {
  ArtworkTextLayoutMode,
  ArtworkTextAlign,
} from '@makeit-pod/core/artwork/engines/text/types';

export interface TextStyle {
  id: string;
  name: string;
  family: string;
  weight: number;
  layoutMode: ArtworkTextLayoutMode;
  size: number;
  lineHeight: number | null;
  letterSpacing: number;
  align: ArtworkTextAlign;
  minSize?: number;
  maxSize?: number;
}

export interface TextStyleGroup {
  id: string;
  name: string;
  styles: TextStyle[];
}

export interface TextStyleState {
  groups: TextStyleGroup[];
  appliedByLayer: Record<string, string | undefined>;
  createGroup: (name: string) => string;
  createTextStyle: (groupId: string, style: Omit<TextStyle, 'id'>) => string;
  updateTextStyle: (styleId: string, patch: Partial<Omit<TextStyle, 'id'>>) => void;
  applyToLayer: (layerId: string, styleId: string) => void;
  detachLayer: (layerId: string) => void;
}

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

function s(
  name: string,
  family: string,
  weight: number,
  layoutMode: ArtworkTextLayoutMode,
  size: number,
  lineHeight: number | null,
  letterSpacing: number,
  minSize?: number,
  maxSize?: number,
): TextStyle {
  return {
    id: nextId('ts'),
    name,
    family,
    weight,
    layoutMode,
    size,
    lineHeight,
    letterSpacing,
    align: 'center',
    minSize,
    maxSize,
  };
}

function seedGroups(): TextStyleGroup[] {
  return [
    {
      id: nextId('grp'),
      name: 'Puma',
      styles: [
        s('Heading', 'Inter', 700, 'fit-width-box', 10, 120, 0, 8, 10),
        s('Body', 'Inter', 400, 'fit-width-box', 10, 120, 0, 8, 10),
        s('Caption', 'Inter', 400, 'fit-width-box', 10, 120, 0, 8, 10),
      ],
    },
    {
      id: nextId('grp'),
      name: 'Adidas',
      styles: [
        s('Title', 'Inter', 700, 'scale-text', 12, 130, 0, 4, 12),
        s('Subtitle', 'Inter', 600, 'scale-text', 12, 130, 0, 4, 12),
        s('Label', 'Inter', 400, 'scale-text', 12, 130, 0, 4, 12),
      ],
    },
    {
      id: nextId('grp'),
      name: 'Nike',
      styles: [
        s('Display', 'Inter', 800, 'fit-width-box', 12, 120, 0, 8, 12),
        s('Body', 'Inter', 400, 'fit-width-box', 10, 140, 0, 8, 12),
      ],
    },
  ];
}

export const useTextStyleStore = create<TextStyleState>((set) => ({
  groups: seedGroups(),
  appliedByLayer: {},

  createGroup: (name) => {
    const id = nextId('grp');
    set((state) => ({ groups: [...state.groups, { id, name, styles: [] }] }));
    return id;
  },

  createTextStyle: (groupId, style) => {
    const id = nextId('ts');
    set((state) => ({
      groups: state.groups.map((group) =>
        group.id === groupId ? { ...group, styles: [...group.styles, { id, ...style }] } : group,
      ),
    }));
    return id;
  },

  updateTextStyle: (styleId, patch) =>
    set((state) => ({
      groups: state.groups.map((group) => ({
        ...group,
        styles: group.styles.map((style) =>
          style.id === styleId ? { ...style, ...patch } : style,
        ),
      })),
    })),

  applyToLayer: (layerId, styleId) =>
    set((state) => ({ appliedByLayer: { ...state.appliedByLayer, [layerId]: styleId } })),

  detachLayer: (layerId) =>
    set((state) => {
      if (!state.appliedByLayer[layerId]) return state;
      const next = { ...state.appliedByLayer };
      delete next[layerId];
      return { appliedByLayer: next };
    }),
}));

export function toStyleDraft({ id: _id, ...draft }: TextStyle): Omit<TextStyle, 'id'> {
  return draft;
}

export function findTextStyle(
  groups: TextStyleGroup[],
  styleId: string | undefined,
): TextStyle | null {
  if (!styleId) return null;
  for (const group of groups) {
    const found = group.styles.find((style) => style.id === styleId);
    if (found) return found;
  }
  return null;
}

export function textStyleDescriptor(style: TextStyle): string {
  if (style.layoutMode === 'scale-text') {
    return `Mn ${style.minSize ?? 'Auto'} / Mx ${style.maxSize ?? 'Auto'}`;
  }
  return `${style.size}/${style.lineHeight ?? 'Auto'}`;
}
