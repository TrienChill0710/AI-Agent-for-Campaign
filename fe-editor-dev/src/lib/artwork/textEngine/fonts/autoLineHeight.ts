import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { fontAutoLineHeightPercent } from '@makeit-pod/core/artwork/engines/text/lineHeight';

export function getAutoLineHeightPercent(family: string, weight: number): number {
  return fontAutoLineHeightPercent(fontEngine.peekLoadedFont({ family, weight }));
}
