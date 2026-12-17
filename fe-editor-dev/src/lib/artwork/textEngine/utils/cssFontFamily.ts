import type { FontCategory } from '@makeit-pod/core/artwork/engines/font/types';
import { getFontEntry } from '@/stores/artwork/fontRegistryStore';

function genericFamily(category: FontCategory | undefined): string {
  switch (category) {
    case 'serif':
      return 'serif';
    case 'monospace':
      return 'monospace';
    case 'handwriting':
      return 'cursive';
    default:
      return 'sans-serif';
  }
}

export function editorCssFontFamily(family: string): string {
  if (family === 'Inter') return 'Inter, sans-serif';
  if (family === 'DM Mono') return '"DM Mono", Inter, monospace';
  const entry = getFontEntry(family);
  return `"${family}", Inter, ${genericFamily(entry?.category)}`;
}
