import type {
  FontCategory,
  FontEntry,
  FontFaceSource,
} from '@makeit-pod/core/artwork/engines/font/types';
import { getFontEntry, registerFont } from '@/stores/artwork/fontRegistryStore';

export type CatalogFont = {
  id: string;
  family: string;
  category: FontCategory;
  weights: number[];
  subset: string;
  hasItalic?: boolean;
};

export interface FontCatalogProvider {
  search(query: string, signal?: AbortSignal): Promise<CatalogFont[]>;
  categories(): FontCategory[];
  toFontEntry(font: CatalogFont): FontEntry;
}

const FONTSOURCE_API = 'https://api.fontsource.org/v1/fonts';
const JSDELIVR_BASE = 'https://cdn.jsdelivr.net/fontsource/fonts';

type FontsourceListItem = {
  id: string;
  family: string;
  subsets: string[];
  weights: number[];
  styles: string[];
  defSubset: string;
  category: string;
  type: string;
};

const KNOWN_CATEGORIES: FontCategory[] = [
  'sans-serif',
  'serif',
  'display',
  'handwriting',
  'monospace',
];

function normalizeCategory(value: string): FontCategory {
  return (KNOWN_CATEGORIES as string[]).includes(value) ? (value as FontCategory) : 'other';
}

function buildFaceUrl(
  id: string,
  subset: string,
  weight: number,
  style: 'normal' | 'italic' = 'normal',
): string {
  return `${JSDELIVR_BASE}/${id}@latest/${subset}-${weight}-${style}.ttf`;
}

let catalogCache: Promise<CatalogFont[]> | null = null;

async function fetchCatalog(signal?: AbortSignal): Promise<CatalogFont[]> {
  if (catalogCache) return catalogCache;
  catalogCache = fetch(FONTSOURCE_API, { signal })
    .then((response) => {
      if (!response.ok) throw new Error('Unable to load font catalog');
      return response.json() as Promise<FontsourceListItem[]>;
    })
    .then((items) =>
      items
        .filter((item) => item.styles.includes('normal') && item.weights.length > 0)
        .map<CatalogFont>((item) => ({
          id: item.id,
          family: item.family,
          category: normalizeCategory(item.category),
          weights: item.weights,
          subset: item.subsets.includes('latin') ? 'latin' : (item.defSubset ?? item.subsets[0]),
          hasItalic: item.styles.includes('italic'),
        })),
    )
    .catch((error) => {
      catalogCache = null;
      throw error;
    });
  return catalogCache;
}

export const fontsourceCatalogProvider: FontCatalogProvider = {
  async search(query, signal) {
    const catalog = await fetchCatalog(signal);
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((font) => font.family.toLowerCase().includes(q));
  },

  categories() {
    return KNOWN_CATEGORIES;
  },

  toFontEntry(font) {
    const faces: FontFaceSource[] = font.weights.map((weight) => ({
      weight,
      url: buildFaceUrl(font.id, font.subset, weight),
    }));
    return {
      family: font.family,
      origin: 'remote',
      category: font.category,
      isVariable: false,
      weights: font.weights,
      faces,
    };
  },
};

export function registerCatalogItalic(font: CatalogFont, family: string): FontEntry {
  const existing = getFontEntry(family);
  if (existing) return existing;
  const style = font.hasItalic ? 'italic' : 'normal';
  const entry: FontEntry = {
    ...fontsourceCatalogProvider.toFontEntry(font),
    family,
    faces: font.weights.map((weight) => ({
      weight,
      url: buildFaceUrl(font.id, font.subset, weight, style),
    })),
  };
  registerFont(entry);
  return entry;
}

export function registerCatalogFont(font: CatalogFont): FontEntry {
  const existing = getFontEntry(font.family);
  if (existing) return existing;
  const entry = fontsourceCatalogProvider.toFontEntry(font);
  registerFont(entry);
  return entry;
}
