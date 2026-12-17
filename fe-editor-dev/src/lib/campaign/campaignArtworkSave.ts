import isEqual from 'lodash/isEqual';
import type {
  CampaignArtworkSelection,
  CampaignVariantMapping,
  VariantMockupLinks,
} from '@/types/campaign.types';
import { keepLinksToMockups } from './campaignMockupLinks';
import type { CampaignSaveStep } from './campaignSaveRequest';

/** What a Step 1 selection saves: the artwork, its mockups and where it sits on them. */
const savedPart = (selection: CampaignArtworkSelection) => ({
  artworkId: selection.artwork?.id ?? null,
  mockupIds: selection.mockups.map((mockup) => mockup.id),
  pageIds: selection.pageIds,
  transforms: selection.transforms,
  sharedRatio: selection.sharedRatio,
  lockAspectRatio: selection.lockAspectRatio,
});

interface ArtworkSaveInput {
  current: CampaignArtworkSelection | null;
  next: CampaignArtworkSelection;
  links: VariantMockupLinks;
  mappings: CampaignVariantMapping[];
  /** Step 2 has products (its mappings may be empty). */
  hasProducts: boolean;
}

/**
 * The save for Step 1 finished with `next`, and the Step 2 links and mappings to keep.
 *
 * - Nothing is saved when `next` changes nothing the server stores (a new title or
 *   thumbnail on the artwork is not stored).
 * - Once Step 2 has products it is sent with Step 1: Step 2 mappings point at the campaign's
 *   mockup records, which the server may re-create when it saves the mockups, so the current
 *   mappings are sent again with them.
 * - Links and mappings to a mockup no longer in `next` are dropped.
 */
export function planArtworkSave({
  current,
  next,
  links,
  mappings,
  hasProducts,
}: ArtworkSaveInput): {
  steps: CampaignSaveStep[];
  links: VariantMockupLinks;
  mappings: CampaignVariantMapping[];
} {
  if (current && isEqual(savedPart(current), savedPart(next))) {
    return { steps: [], links, mappings };
  }
  const kept = keepLinksToMockups(next.mockups, links, mappings);
  const sendProducts = hasProducts || kept.mappings.length !== mappings.length;
  return { steps: sendProducts ? ['artwork', 'products'] : ['artwork'], ...kept };
}
