import type React from 'react';
import PresetLoadError from '@/components/artwork/editor/panels/presets/shared/PresetLoadError';
import { OBJECT_LIBRARY_TEXT } from '@/constants/artworkObject.constants';

/** Shown instead of the "No objects yet" empty state when the library failed to load. */
export default function ObjectLibraryLoadError({
  onRetry,
}: {
  onRetry: () => void;
}): React.ReactElement {
  return (
    <PresetLoadError
      text={OBJECT_LIBRARY_TEXT.loadError}
      retryLabel={OBJECT_LIBRARY_TEXT.retry}
      onRetry={onRetry}
    />
  );
}
