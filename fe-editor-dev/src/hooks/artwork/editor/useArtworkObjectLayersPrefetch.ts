'use client';

import { useCallback, useRef } from 'react';
import {
  placeArtworkObjectRemote,
  type PlacedArtworkObjectLayers,
} from '@/lib/artwork/artworkObjectApi';

type PlaceRequestParams = { objectId: number; artworkId: number; layoutId: number };

/**
 * Starts `/place` early (on press, before the click/drop lands) and keeps each
 * object's layers for the session, so placing does not wait on the network.
 * An object's layers never change (only its name can be edited) and the
 * editor clones them with new ids on every placement, so reusing them is safe.
 *
 * Each `/place` call also bumps the object's `lastUsedAt`: a placement served
 * by a response an earlier placement already used re-sends `/place` in the
 * background for that. `onPlaceRecorded` runs whenever a `/place` succeeds.
 */
export function useArtworkObjectLayersPrefetch(onPlaceRecorded: () => void) {
  /** `${artworkId}:${objectId}` → in-flight or resolved layers. */
  const requestsRef = useRef(new Map<string, Promise<PlacedArtworkObjectLayers>>());
  /** Requests whose `/place` call no placement has used yet. */
  const unusedRef = useRef(new Set<string>());

  const request = useCallback(
    (key: string, params: PlaceRequestParams) => {
      const promise = placeArtworkObjectRemote(params);
      requestsRef.current.set(key, promise);
      unusedRef.current.add(key);
      promise.then(onPlaceRecorded, () => {
        // Let the next press/placement retry instead of replaying the failure.
        if (requestsRef.current.get(key) === promise) requestsRef.current.delete(key);
        unusedRef.current.delete(key);
      });
      return promise;
    },
    [onPlaceRecorded],
  );

  /** Warms the cache; a no-op when the object is cached or being fetched. */
  const prefetch = useCallback(
    (params: PlaceRequestParams) => {
      const key = `${params.artworkId}:${params.objectId}`;
      if (!requestsRef.current.has(key)) void request(key, params);
    },
    [request],
  );

  /** Resolves the layers for one placement, reusing a cached/in-flight request. */
  const takeLayers = useCallback(
    (params: PlaceRequestParams): Promise<PlacedArtworkObjectLayers> => {
      const key = `${params.artworkId}:${params.objectId}`;
      const cached = requestsRef.current.get(key);
      if (!cached) {
        const promise = request(key, params);
        unusedRef.current.delete(key);
        return promise;
      }
      if (unusedRef.current.has(key)) {
        unusedRef.current.delete(key);
      } else {
        // Background `/place` only records the use (`lastUsedAt`); the layers
        // it returns are the same, so the cached ones are placed right away.
        placeArtworkObjectRemote(params).then(onPlaceRecorded, (error: unknown) =>
          console.error('Failed to record artwork object use:', error),
        );
      }
      return cached;
    },
    [request, onPlaceRecorded],
  );

  return { prefetch, takeLayers };
}
