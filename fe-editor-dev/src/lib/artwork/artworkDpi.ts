import type { ArtworkResponseDto } from '@/lib/api/types.gen';
import { getDefaultSetupResolution } from '@/lib/artwork/setupArtwork';

type DpiCarrier = { dpi?: number };

export function readArtworkDpi(artwork: ArtworkResponseDto | undefined): number {
  const dpi = (artwork as DpiCarrier | undefined)?.dpi;
  return typeof dpi === 'number' && dpi > 0 ? dpi : getDefaultSetupResolution();
}

export function withArtworkDpi<T extends object>(body: T, dpi: number | undefined): T {
  return dpi === undefined ? body : ({ ...body, dpi } satisfies T & DpiCarrier);
}
