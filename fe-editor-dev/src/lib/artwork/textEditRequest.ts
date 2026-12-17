type TextEditRequestListener = (layerId: string) => void;

const listeners = new Set<TextEditRequestListener>();

export function requestTextEdit(layerId: string): void {
  requestAnimationFrame(() => {
    for (const listener of listeners) listener(layerId);
  });
}

export function onTextEditRequest(listener: TextEditRequestListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
