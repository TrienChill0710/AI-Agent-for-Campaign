import { create } from 'zustand';

const STORAGE_KEY = 'artwork-recent-fonts';
const MAX_RECENT_FONTS = 5;

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((family): family is string => typeof family === 'string')
      : [];
  } catch {
    return [];
  }
}

function write(families: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(families));
  } catch {
    /* storage unavailable — recents just stay in memory */
  }
}

interface RecentFontsState {
  families: string[];
  hydrate: () => void;
  push: (family: string) => void;
}

export const useRecentFontsStore = create<RecentFontsState>((set, get) => ({
  families: [],
  hydrate: () => set({ families: read() }),
  push: (family) => {
    const next = [family, ...get().families.filter((item) => item !== family)].slice(
      0,
      MAX_RECENT_FONTS,
    );
    write(next);
    set({ families: next });
  },
}));
