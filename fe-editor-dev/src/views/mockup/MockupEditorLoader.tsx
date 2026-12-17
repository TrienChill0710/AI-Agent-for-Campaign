'use client';

import dynamic from 'next/dynamic';
import BrandLoader from '@/components/common/BrandLoader';

/**
 * Client boundary that lazy-loads the mockup editor view.
 *
 * The Konva canvas inside is already deferred via `KonvaCanvasLoader`; this
 * additionally keeps the editor UI shell (panels, warp/perspective helpers) out
 * of the route's First Load JS so the page renders a light loading state first.
 * Mirrors the artwork editor's loader.
 */
const MockupEditorLoader = dynamic(() => import('./EditorView'), {
  ssr: false,
  loading: () => <BrandLoader label='Loading editor' />,
});

export default MockupEditorLoader;
