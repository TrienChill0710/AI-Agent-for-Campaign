import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Modifier,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

export function useOptionSortSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

const dragScrollStarts = new WeakMap<Event, { top: number; height: number }>();

export const restrictToScrollParent: Modifier = ({
  transform,
  activatorEvent,
  draggingNodeRect,
  scrollableAncestors,
  scrollableAncestorRects,
}) => {
  const scroller = scrollableAncestors[0];
  const bounds = scrollableAncestorRects[0];
  if (!scroller || !bounds || !draggingNodeRect || !activatorEvent) return { ...transform, x: 0 };
  let start = dragScrollStarts.get(activatorEvent);
  if (!start) {
    start = { top: scroller.scrollTop, height: scroller.scrollHeight };
    dragScrollStarts.set(activatorEvent, start);
  }
  const minY = bounds.top - draggingNodeRect.top - scroller.scrollTop;
  const maxY = bounds.top - draggingNodeRect.bottom + start.height - scroller.scrollTop;
  return { ...transform, x: 0, y: Math.max(minY, Math.min(maxY, transform.y)) };
};

export const OPTION_SORT_MODIFIERS = [restrictToScrollParent];
