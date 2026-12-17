/**
 * Timing for replies that stream canned text (the preview has no engine clock).
 * Fiora chat owns its own clock; these only stagger the preview's reference tiles.
 */
export const TILE_INTERVAL_MS = [600, 900] as const;

export function tileMs(random: () => number = Math.random) {
  const [min, max] = TILE_INTERVAL_MS;
  return Math.round(min + random() * (max - min));
}
