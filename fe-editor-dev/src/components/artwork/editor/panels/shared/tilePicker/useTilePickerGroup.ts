import { useState } from 'react';

/** What a `TilePickerSection` needs to share one open picker with its siblings. */
export interface TilePickerGroupProps {
  storageKey: string;
  isPickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
}

/**
 * One open tile picker at a time among a panel's groups (keyboard opening included),
 * remembered with its layer: selecting another layer closes it, and going back does not
 * reopen it. Each group keeps its "recently used" list under `makeit_recent_<plugin>_<group>`.
 */
export function useTilePickerGroup<G extends string>(
  plugin: string,
  layerId: string | undefined,
): (group: G) => TilePickerGroupProps {
  const [open, setOpen] = useState<{ layerId: string; group: G }>();
  // Forget a picker left open on another layer (state update during render, React-sanctioned).
  if (open && open.layerId !== layerId) setOpen(undefined);

  return (group) => ({
    storageKey: `makeit_recent_${plugin}_${group}`,
    isPickerOpen: open?.layerId === layerId && open?.group === group,
    onPickerOpenChange: (isOpen) => setOpen(isOpen && layerId ? { layerId, group } : undefined),
  });
}
