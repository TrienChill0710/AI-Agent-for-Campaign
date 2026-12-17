'use client';

import { useEffect, useState } from 'react';
import { paletteThumbnailFile } from '@/utils/paletteThumbnail.util';

/**
 * A picture of a palette's stripes, for its thumbnail editor to open on while the palette
 * has no thumbnail of its own. Drawn only while `enabled`, and released after.
 */
export function usePaletteStripesUrl(colors: string[], name: string, enabled: boolean) {
  const [url, setUrl] = useState<string>();
  const hexes = colors.filter((color) => color.startsWith('#'));
  const key = hexes.join(',');

  useEffect(() => {
    if (!enabled || !key) {
      setUrl(undefined);
      return;
    }
    let isCurrent = true;
    let objectUrl: string | undefined;
    paletteThumbnailFile(
      key.split(',').map((hex) => ({ hex })),
      name,
    )
      .then((file) => {
        if (!isCurrent) return;
        objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [enabled, key, name]);

  return url;
}
