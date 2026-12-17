'use client';

import dynamic from 'next/dynamic';
import BrandLoader from '@/components/common/BrandLoader';

/**
 * Client boundary that lazy-loads the heavy Konva-based artwork editor.
 *
 * The editor pulls in `react-konva`/`konva` and the whole canvas subtree, so we
 * defer it to its own chunk (`ssr: false` — Konva is client/WebGL only) instead
 * of shipping it in the route's First Load JS. Server pages render this loader.
 */
const ArtworkEditorLoader = dynamic(() => import('./ArtworkEditorView'), {
  ssr: false,
  loading: () => <BrandLoader label='Loading editor' />,
});

export default ArtworkEditorLoader;
