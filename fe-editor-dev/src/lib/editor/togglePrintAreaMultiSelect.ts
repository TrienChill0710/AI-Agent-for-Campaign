export function togglePrintAreaMultiSelect(
  selectedIds: string[],
  singleSelectedId: string | null,
  id: string,
) {
  const current =
    selectedIds.length === 0 && singleSelectedId && singleSelectedId !== id
      ? [singleSelectedId]
      : selectedIds;
  return current.includes(id) ? current.filter((other) => other !== id) : [...current, id];
}
