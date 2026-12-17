import type { Key } from 'react-aria-components';

export function resolveGroupedSelection(
  keys: readonly Key[],
  previous: readonly string[],
  groupKeys: readonly string[],
): string | null {
  const next = keys.map(String);
  const added = next.find((key) => !previous.includes(key));
  if (added && groupKeys.includes(added)) return added;
  return next.find((key) => groupKeys.includes(key) && previous.includes(key)) ?? null;
}
