'use client';

import { useCallback, useEffect, useRef } from 'react';
import { PixiPerspectiveLiveRenderer } from '@/lib/editor/pixiPerspectiveLiveRenderer';

export function usePerspectiveRenderer({
  enabled,
  onReady,
}: {
  enabled: boolean;
  onReady?: () => void;
}) {
  const rendererRef = useRef<PixiPerspectiveLiveRenderer | null>(null);
  const initRef = useRef<Promise<PixiPerspectiveLiveRenderer> | null>(null);
  const isUnmountedRef = useRef(false);
  const pendingRef = useRef(false);
  const onReadyRef = useRef(onReady);
  const textureKeyRef = useRef('');

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      rendererRef.current?.destroy();
      rendererRef.current = null;
      initRef.current = null;
      textureKeyRef.current = '';
    };
  }, []);

  const ensureRenderer = useCallback(() => {
    if (rendererRef.current || initRef.current) return;

    initRef.current = PixiPerspectiveLiveRenderer.create();
    initRef.current
      .then((renderer) => {
        if (isUnmountedRef.current) {
          renderer.destroy();
          return;
        }

        rendererRef.current = renderer;
        if (pendingRef.current) {
          pendingRef.current = false;
          onReadyRef.current?.();
        }
      })
      .catch(() => {
        initRef.current = null;
      });
  }, []);

  useEffect(() => {
    if (enabled) ensureRenderer();
  }, [enabled, ensureRenderer]);

  const acquireRenderer = useCallback(() => {
    if (rendererRef.current) return rendererRef.current;

    pendingRef.current = true;
    ensureRenderer();
    return null;
  }, [ensureRenderer]);

  const syncSource = useCallback(
    (renderer: PixiPerspectiveLiveRenderer, sourceCanvas: HTMLCanvasElement, key: string) => {
      if (textureKeyRef.current !== key) {
        renderer.setSource(sourceCanvas);
        textureKeyRef.current = key;
        return;
      }
      renderer.updateSource();
    },
    [],
  );

  return { acquireRenderer, syncSource, isUnmountedRef };
}
