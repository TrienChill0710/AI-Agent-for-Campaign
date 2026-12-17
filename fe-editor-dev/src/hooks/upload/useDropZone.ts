import type React from 'react';
import { useCallback, useState } from 'react';
import { filesFromDrop } from '@/utils/fileUpload.util';

export function useDropZone(onFiles: (files: File[]) => void) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === 'dragenter' || event.type === 'dragover') {
      setDragActive(true);
      return;
    }
    if (event.type !== 'dragleave') return;
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setDragActive(false);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setDragActive(false);

      void filesFromDrop(event.dataTransfer).then((files) => {
        if (files.length > 0) onFiles(files);
      });
    },
    [onFiles],
  );

  return { dragActive, handleDrag, handleDrop };
}
