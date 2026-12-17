import { resetMissingFontReports } from '@/lib/artwork/textEngine/fonts/missingFontNotice';
import { loadArtworkUserFonts } from '@/lib/artwork/textEngine/fonts/providers/fontBackend';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

function isFontFamilyInUse(family: string): boolean {
  const { layoutItems, baseline, past, future } = useArtworkEditorStore.getState();
  return JSON.stringify([layoutItems, baseline, past, future]).includes(JSON.stringify(family));
}

export function syncArtworkUserFonts(artworkId: number | null): Promise<void> {
  if (artworkId === null) resetMissingFontReports();
  return loadArtworkUserFonts(artworkId, isFontFamilyInUse);
}
