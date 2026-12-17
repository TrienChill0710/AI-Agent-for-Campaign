import type {
  CampaignVariantMapping,
  SelectionItem,
  VariantMockupLinks,
} from '@/types/campaign.types';

/**
 * Step 2 links and mappings without those to a mockup that is no longer in Step 1. A link to
 * a removed mockup is not shown in Step 2 and the server cannot keep it. Returns the same
 * objects when nothing is dropped.
 */
export function keepLinksToMockups(
  mockups: Pick<SelectionItem, 'id'>[],
  links: VariantMockupLinks,
  mappings: CampaignVariantMapping[],
): { links: VariantMockupLinks; mappings: CampaignVariantMapping[] } {
  const ids = new Set(mockups.map((mockup) => mockup.id));
  const linkEntries = Object.entries(links);
  const keptLinks = linkEntries.filter(([, mockupId]) => ids.has(mockupId));
  const keptMappings = mappings.filter((mapping) => ids.has(mapping.mockupId));
  return {
    links: keptLinks.length === linkEntries.length ? links : Object.fromEntries(keptLinks),
    mappings: keptMappings.length === mappings.length ? mappings : keptMappings,
  };
}
