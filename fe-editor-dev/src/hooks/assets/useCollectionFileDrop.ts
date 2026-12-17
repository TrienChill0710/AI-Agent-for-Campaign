'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { filesFromDrop } from '@/utils/fileUpload.util';

const COLLECTION_SELECTOR = '[data-drop-collection]';

export interface FileDropTarget {
  collectionId: number | null;
  name: string;
}

export interface CollectionFileDrop {
  bind: {
    onDragEnter: (event: React.DragEvent) => void;
    onDragOver: (event: React.DragEvent) => void;
    onDragLeave: (event: React.DragEvent) => void;
    onDrop: (event: React.DragEvent) => void;
  };
  subscribe: (listener: () => void) => () => void;
  getTarget: () => FileDropTarget | null;
}

const isFileDrag = (event: React.DragEvent | DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

function targetUnder(
  event: React.DragEvent,
  fallbackLabel: string,
): { card: Element | null; target: FileDropTarget } {
  const card = (event.target as Element).closest?.(COLLECTION_SELECTOR) ?? null;
  return {
    card,
    target: card
      ? {
          collectionId: Number(card.getAttribute('data-drop-collection')),
          name: card.getAttribute('data-drop-name') ?? fallbackLabel,
        }
      : { collectionId: null, name: fallbackLabel },
  };
}

export function useCollectionFileDrop(
  onFiles: (files: File[], collectionId: number | null, collectionName?: string) => void,
  fallbackLabel: string,
): CollectionFileDrop {
  const current = useRef<FileDropTarget | null>(null);
  const listeners = useRef(new Set<() => void>());
  const markedCard = useRef<Element | null>(null);
  const grid = useRef<HTMLElement | null>(null);

  const show = useCallback((card: Element | null, target: FileDropTarget | null) => {
    if (markedCard.current !== card) {
      markedCard.current?.removeAttribute('data-drop-over');
      card?.setAttribute('data-drop-over', '');
      markedCard.current = card;
    }
    grid.current?.toggleAttribute('data-drop-grid', target?.collectionId === null);

    const before = current.current;
    if (before?.collectionId === target?.collectionId && before?.name === target?.name) return;
    current.current = target;
    for (const listener of listeners.current) listener();
  }, []);

  const hover = useCallback(
    (event: React.DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      grid.current = event.currentTarget as HTMLElement;
      const { card, target } = targetUnder(event, fallbackLabel);
      show(card, target);
    },
    [fallbackLabel, show],
  );

  const handleDragLeave = useCallback(
    (event: React.DragEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && event.currentTarget.contains(next)) return;
      show(null, null);
    },
    [show],
  );

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      const { target } = targetUnder(event, fallbackLabel);
      show(null, null);
      void filesFromDrop(event.dataTransfer, { keepPaths: true }).then((files) => {
        if (files.length > 0) {
          onFiles(
            files,
            target.collectionId,
            target.collectionId === null ? undefined : target.name,
          );
        }
      });
    },
    [fallbackLabel, onFiles, show],
  );

  useEffect(() => {
    const swallow = (event: DragEvent) => {
      if (isFileDrag(event)) event.preventDefault();
    };
    window.addEventListener('dragover', swallow);
    window.addEventListener('drop', swallow);
    return () => {
      window.removeEventListener('dragover', swallow);
      window.removeEventListener('drop', swallow);
    };
  }, []);

  return useMemo(
    () => ({
      bind: {
        onDragEnter: hover,
        onDragOver: hover,
        onDragLeave: handleDragLeave,
        onDrop: handleDrop,
      },
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
      getTarget: () => current.current,
    }),
    [hover, handleDragLeave, handleDrop],
  );
}
