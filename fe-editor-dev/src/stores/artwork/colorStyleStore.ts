import { create } from 'zustand';

export interface ColorStyle {
  id: string;
  name: string;
  color: string;
  opacity: number;
  colorMode?: 'solid' | 'gradient';
  gradient?: {
    start: { color: string; opacity: number };
    end: { color: string; opacity: number };
  };
}

export interface ColorStyleGroup {
  id: string;
  name: string;
  styles: ColorStyle[];
}

export interface ColorStyleState {
  groups: ColorStyleGroup[];
  appliedByLayer: Record<string, string | undefined>;
  createColorStyle: (groupId: string, style: Omit<ColorStyle, 'id'>) => string;
  updateColorStyle: (styleId: string, patch: Partial<Omit<ColorStyle, 'id'>>) => void;
  applyToLayer: (layerId: string, styleId: string) => void;
  detachLayer: (layerId: string) => void;
}

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

function s(name: string, color: string, opacity = 100): ColorStyle {
  return { id: nextId('cs'), name, color, opacity };
}

function seedGroups(): ColorStyleGroup[] {
  return [
    {
      id: nextId('grp'),
      name: 'Puma',
      styles: [
        s('Emerald', '#17C964'),
        s('Rose', '#FAA0BF'),
        s('Sky', '#99C7FB'),
        s('Sand', '#F9C97C'),
        s('Amber', '#F5A524'),
        s('Powder', '#CCE3FD'),
        s('Cornflower', '#99C7FB'),
        s('Silver', '#E4E4E7'),
        s('Mint', '#A2E9C1'),
        s('Stone', '#BABABA', 40),
        s('Graphite', '#7C7C7C', 40),
      ],
    },
    {
      id: nextId('grp'),
      name: 'Adidas',
      styles: [
        s('Emerald', '#17C964'),
        s('Rose', '#FAA0BF'),
        s('Sky', '#99C7FB'),
        s('Sand', '#F9C97C'),
        s('Amber', '#F5A524'),
        s('Powder', '#CCE3FD'),
      ],
    },
    {
      id: nextId('grp'),
      name: 'Nike',
      styles: [
        s('Emerald', '#17C964'),
        s('Rose', '#FAA0BF'),
        s('Sky', '#99C7FB'),
        s('Amber', '#F5A524'),
      ],
    },
    {
      id: nextId('grp'),
      name: 'Gucci',
      styles: [
        s('Emerald', '#17C964', 35),
        s('Rose', '#FAA0BF', 35),
        s('Sky', '#99C7FB', 35),
        s('Sand', '#F9C97C', 35),
        s('Amber', '#F5A524', 35),
        s('Powder', '#CCE3FD', 35),
      ],
    },
  ];
}

export const useColorStyleStore = create<ColorStyleState>((set) => ({
  groups: seedGroups(),
  appliedByLayer: {},

  createColorStyle: (groupId, style) => {
    const id = nextId('cs');
    set((state) => ({
      groups: state.groups.map((group) =>
        group.id === groupId ? { ...group, styles: [...group.styles, { id, ...style }] } : group,
      ),
    }));
    return id;
  },

  updateColorStyle: (styleId, patch) =>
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

export function findColorStyle(
  groups: ColorStyleGroup[],
  styleId: string | undefined,
): ColorStyle | null {
  if (!styleId) return null;
  for (const group of groups) {
    const found = group.styles.find((style) => style.id === styleId);
    if (found) return found;
  }
  return null;
}
