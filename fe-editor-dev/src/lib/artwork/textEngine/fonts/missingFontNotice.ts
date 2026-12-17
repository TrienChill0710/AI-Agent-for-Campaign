import toast from '@/components/system/Toast/Toast';
import { getFontEntry, useFontRegistryStore } from '@/stores/artwork/fontRegistryStore';
import { whenArtworkUserFontsLoaded } from './providers/fontBackend';

const reportedFamilies = new Set<string>();

useFontRegistryStore.subscribe((state) => {
  for (const family of reportedFamilies) {
    if (state.entries[family]) reportedFamilies.delete(family);
  }
});

export async function reportMissingFont(family: string, fallbackFamily: string): Promise<void> {
  if (reportedFamilies.has(family)) return;
  reportedFamilies.add(family);
  await whenArtworkUserFontsLoaded();
  if (getFontEntry(family)) {
    reportedFamilies.delete(family);
    return;
  }
  toast.warn(
    `Font "${family}" is unavailable.`,
    `The text is displayed in ${fallbackFamily} instead.`,
  );
}

export function resetMissingFontReports(): void {
  reportedFamilies.clear();
}
