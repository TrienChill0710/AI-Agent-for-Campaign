import type { ElementType } from '@/types/element.types';

interface ElementEndpoint {
  segment: 'cliparts' | 'vectors' | 'fonts' | 'patterns' | 'colors';
  reorderIdKey: 'clipartId' | 'vectorId' | 'fontId' | 'patternId' | 'colorId';
  pluralLabel: string;
}

export const ELEMENT_ENDPOINTS: Record<ElementType, ElementEndpoint> = {
  clipart: { segment: 'cliparts', reorderIdKey: 'clipartId', pluralLabel: 'Cliparts' },
  vector: { segment: 'vectors', reorderIdKey: 'vectorId', pluralLabel: 'Vectors' },
  font: { segment: 'fonts', reorderIdKey: 'fontId', pluralLabel: 'Fonts' },
  pattern: { segment: 'patterns', reorderIdKey: 'patternId', pluralLabel: 'Patterns' },
  color: { segment: 'colors', reorderIdKey: 'colorId', pluralLabel: 'Colors' },
};
