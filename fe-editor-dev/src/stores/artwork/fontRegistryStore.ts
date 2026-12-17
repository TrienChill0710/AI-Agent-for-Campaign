import { create } from 'zustand';
import { BUILTIN_FONT_ENTRIES } from '@/lib/artwork/textEngine/fonts/builtinFonts';
import type { FontEntry } from '@makeit-pod/core/artwork/engines/font/types';

export interface FontRegistryState {
  entries: Record<string, FontEntry>;
  register: (entry: FontEntry) => void;
  registerMany: (entries: FontEntry[]) => void;
  replaceUserFonts: (entries: FontEntry[], keepFamilies?: ReadonlySet<string>) => void;
  unregisterUserFont: (family: string) => void;
  has: (family: string) => boolean;
}

function seed(): Record<string, FontEntry> {
  const map: Record<string, FontEntry> = {};
  for (const entry of BUILTIN_FONT_ENTRIES) map[entry.family] = entry;
  return map;
}

export const useFontRegistryStore = create<FontRegistryState>((set, get) => ({
  entries: seed(),
  register: (entry) =>
    set((state) => {
      if (state.entries[entry.family] === entry) return state;
      if (entry.origin !== 'user') return { entries: { ...state.entries, [entry.family]: entry } };
      const { [entry.family]: _previous, ...rest } = state.entries;
      return { entries: { ...rest, [entry.family]: entry } };
    }),
  registerMany: (incoming) =>
    set((state) => {
      const next = { ...state.entries };
      for (const entry of incoming) next[entry.family] = entry;
      return { entries: next };
    }),
  replaceUserFonts: (incoming, keepFamilies) =>
    set((state) => {
      const next: Record<string, FontEntry> = {};
      for (const entry of Object.values(state.entries)) {
        if (entry.origin !== 'user' || keepFamilies?.has(entry.family)) next[entry.family] = entry;
      }
      for (const entry of incoming) {
        if (next[entry.family]?.origin === 'builtin') continue;
        delete next[entry.family];
        next[entry.family] = entry;
      }
      return { entries: next };
    }),
  unregisterUserFont: (family) =>
    set((state) => {
      if (state.entries[family]?.origin !== 'user') return state;
      const { [family]: _removed, ...entries } = state.entries;
      return { entries };
    }),
  has: (family) => family in get().entries,
}));

export function getFontEntry(family: string): FontEntry | undefined {
  return useFontRegistryStore.getState().entries[family];
}

export function listFontEntries(): FontEntry[] {
  return Object.values(useFontRegistryStore.getState().entries);
}

export function registerFont(entry: FontEntry): void {
  useFontRegistryStore.getState().register(entry);
}

export function replaceUserFonts(entries: FontEntry[], keepFamilies?: ReadonlySet<string>): void {
  useFontRegistryStore.getState().replaceUserFonts(entries, keepFamilies);
}

export function unregisterUserFont(family: string): void {
  useFontRegistryStore.getState().unregisterUserFont(family);
}

export function registerFonts(entries: FontEntry[]): void {
  useFontRegistryStore.getState().registerMany(entries);
}

export function searchFontEntries(query: string): FontEntry[] {
  const q = query.trim().toLowerCase();
  const all = listFontEntries();
  const filtered = q ? all.filter((e) => e.family.toLowerCase().includes(q)) : all;
  const originRank: Record<FontEntry['origin'], number> = { builtin: 0, user: 1, remote: 2 };
  return filtered.sort((a, b) => {
    const byOrigin = originRank[a.origin] - originRank[b.origin];
    return byOrigin !== 0 ? byOrigin : a.family.localeCompare(b.family);
  });
}
