import { createContext } from 'react';
import type { ArtworkEditorState } from '@/stores/artworkEditorStore';

/**
 * Reads from the store whether Personalize mode dims the nearest object around a layer
 * (`null` outside objects). A reader, not a flag, so the dim never re-renders the children.
 */
export const DimmedAncestorContext = createContext<((state: ArtworkEditorState) => boolean) | null>(
  null,
);
