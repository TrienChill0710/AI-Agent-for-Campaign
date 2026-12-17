import { beforeEach, describe, expect, it, vi } from 'vitest';
import { registerFont } from '@/stores/artwork/fontRegistryStore';
import { reportMissingFont, resetMissingFontReports } from '../missingFontNotice';

const toastWarn = vi.hoisted(() => vi.fn());
const whenArtworkUserFontsLoaded = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({ default: { warn: toastWarn } }));
vi.mock('../providers/fontBackend', () => ({ whenArtworkUserFontsLoaded }));

describe('reportMissingFont', () => {
  beforeEach(() => {
    toastWarn.mockReset();
    whenArtworkUserFontsLoaded.mockReset().mockResolvedValue(undefined);
    resetMissingFontReports();
  });

  it('warns once per missing family', async () => {
    await reportMissingFont('Ghost', 'Inter');
    await reportMissingFont('Ghost', 'Inter');

    expect(toastWarn).toHaveBeenCalledTimes(1);
    expect(toastWarn).toHaveBeenCalledWith(
      'Font "Ghost" is unavailable.',
      'The text is displayed in Inter instead.',
    );
  });

  it('stays silent when the family registers while the user fonts finish loading', async () => {
    whenArtworkUserFontsLoaded.mockImplementation(async () => {
      registerFont({
        family: 'Late Family',
        origin: 'user',
        category: 'other',
        isVariable: false,
        weights: [400],
        faces: [{ weight: 400, url: 'https://cdn/late.ttf' }],
      });
    });

    await reportMissingFont('Late Family', 'Inter');

    expect(toastWarn).not.toHaveBeenCalled();
  });
});
