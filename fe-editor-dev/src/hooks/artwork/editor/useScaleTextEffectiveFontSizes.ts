import { useEffect, useRef, useState } from 'react';
import type { ArtworkTextLayerModel } from '@makeit-pod/core/artwork/layers/text/schema';
import { getScaleTextEffectiveFontSize } from '@/lib/artwork/textEngine/layout/scaleTextEffectiveFontSize';
import { withTextAffixes } from '@makeit-pod/core/artwork/layers/text/textAffix';
import { isScaleTextBox } from '@makeit-pod/core/artwork/layers/text/textLayoutMode';

export function useScaleTextEffectiveFontSizes(
  layers: readonly ArtworkTextLayerModel[],
): (number | null)[] {
  const [sizes, setSizes] = useState<(number | null)[]>([]);
  const tokenRef = useRef(0);

  useEffect(() => {
    tokenRef.current += 1;
    const token = tokenRef.current;
    if (!layers.some(isScaleTextBox)) {
      setSizes((prev) => (prev.length ? [] : prev));
      return;
    }
    void Promise.all(
      layers.map((layer) =>
        isScaleTextBox(layer) ? getScaleTextEffectiveFontSize(withTextAffixes(layer)) : null,
      ),
    ).then((values) => {
      if (tokenRef.current === token) setSizes(values);
    });
  }, [layers]);

  return sizes;
}
