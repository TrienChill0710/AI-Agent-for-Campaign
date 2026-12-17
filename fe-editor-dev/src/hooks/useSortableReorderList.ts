'use client';

import {
  closestCenter,
  type DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

/**
 * Shared dnd-kit wiring for a single vertical sortable list keyed by item id
 * (mouse drag with a 4px activation threshold, touch long-press, keyboard
 * arrows). Extracted from `OptionValueList.tsx` (the original pattern) once
 * `ArtworkPagesSortableList.tsx` copied it verbatim — kept to exactly the
 * common shape both call sites need; add options here only when a third
 * caller needs something different.
 *
 * Usage: pass `ids` (in current display order) and an `onReorder(from, to)`
 * callback; spread `dndContextProps` onto `<DndContext>`.
 */
export function useSortableReorderList(
  ids: readonly string[],
  onReorder: (fromIndex: number, toIndex: number) => void,
): {
  dndContextProps: Pick<
    React.ComponentProps<typeof DndContext>,
    'sensors' | 'collisionDetection' | 'onDragEnd'
  >;
} {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const fromIndex = ids.indexOf(String(active.id));
    const toIndex = ids.indexOf(String(over.id));
    if (fromIndex < 0 || toIndex < 0) return;
    onReorder(fromIndex, toIndex);
  };

  return {
    dndContextProps: {
      sensors,
      collisionDetection: closestCenter,
      onDragEnd: handleDragEnd,
    },
  };
}
