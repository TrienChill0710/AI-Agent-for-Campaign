'use client';

import { useCallback, useRef } from 'react';
import { useArtworkEditorActions } from '@/stores/artworkEditorStore';

/** Minimal event shape consumed by board select/click handlers. Avoids faking a
 *  full `React.MouseEvent` and removes the `as React.MouseEvent` casts at call sites. */
export type BoardSelectEvent = {
  shiftKey: boolean;
  type: 'mousedown' | 'click' | 'dblclick';
};

type Params = {
  selectedLayoutIds: string[];
};

export function useBoardSelectionActions({ selectedLayoutIds }: Params) {
  const { setActiveLayoutId, setSelectedLayoutIds, moveLayout, moveLayouts } =
    useArtworkEditorActions();

  const pointerDownAddedRef = useRef(false);

  const handleBoardSelect = useCallback(
    (layoutId: string, event: BoardSelectEvent) => {
      const isAlreadySelected = selectedLayoutIds.includes(layoutId);
      const isMultiSelectedLayout = selectedLayoutIds.length > 1 && isAlreadySelected;

      pointerDownAddedRef.current = false;

      if (event.shiftKey) {
        if (isAlreadySelected) {
          return;
        }

        pointerDownAddedRef.current = true;
        setSelectedLayoutIds([...selectedLayoutIds, layoutId], layoutId);
        return;
      }

      if (isMultiSelectedLayout && event.type !== 'dblclick') {
        return;
      }

      if (!isAlreadySelected) {
        pointerDownAddedRef.current = true;
        setActiveLayoutId(layoutId);
      } else if (!isMultiSelectedLayout) {
        // Board is already the single selected layout — re-affirm selection to clear
        // any selected layers (clicking the board background deselects text layers).
        setActiveLayoutId(layoutId);
      }
    },
    [selectedLayoutIds, setActiveLayoutId, setSelectedLayoutIds],
  );

  const handleBoardClick = useCallback(
    (layoutId: string, event: BoardSelectEvent) => {
      if (pointerDownAddedRef.current) {
        pointerDownAddedRef.current = false;
        return;
      }

      const isAlreadySelected = selectedLayoutIds.includes(layoutId);
      const isMultiSelectedLayout = selectedLayoutIds.length > 1 && isAlreadySelected;

      if (event.shiftKey) {
        if (isAlreadySelected) {
          const nextIds = selectedLayoutIds.filter((id) => id !== layoutId);
          setSelectedLayoutIds(nextIds, nextIds.at(-1));
          return;
        }

        setSelectedLayoutIds([...selectedLayoutIds, layoutId], layoutId);
        return;
      }

      if (isMultiSelectedLayout) {
        setActiveLayoutId(layoutId);
        return;
      }

      setActiveLayoutId(layoutId);
    },
    [selectedLayoutIds, setActiveLayoutId, setSelectedLayoutIds],
  );

  const handleMoveLayout = useCallback(
    (layoutId: string, x: number, y: number) => {
      if (selectedLayoutIds.includes(layoutId) && selectedLayoutIds.length > 1) {
        moveLayouts(selectedLayoutIds, layoutId, x, y);
        return;
      }
      moveLayout(layoutId, x, y);
    },
    [selectedLayoutIds, moveLayouts, moveLayout],
  );

  return {
    handleBoardSelect,
    handleBoardClick,
    handleMoveLayout,
  };
}
