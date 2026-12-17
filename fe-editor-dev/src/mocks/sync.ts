import type { SyncGroup } from '@/components/library/SyncModal';

const TILES = ['/mock/folder-tile-1.png', '/mock/folder-tile-2.png', '/mock/folder-tile-3.png'];

/** A campaign row shows the campaign's own product picture, never one of the synced items. */
const CAMPAIGNS = [
  { name: 'Summer Campaign', image: 'men1.png' },
  { name: 'Halloween Drop', image: 'women1.png' },
  { name: 'Black Friday', image: 'kid1.png' },
  { name: 'Holiday Bundle', image: 'acc1.png' },
  { name: 'Spring Refresh', image: 'home1.png' },
];

export const MOCK_SYNC_GROUPS: SyncGroup[] = ['Outline 1', 'Filled 2', 'Sticker 3'].map(
  (name, groupIndex) => ({
    id: -(groupIndex + 1),
    name,
    previews: TILES,
    campaigns: CAMPAIGNS.slice(0, 5 - groupIndex).map((campaign, index) => ({
      id: (groupIndex + 1) * -100 - index,
      name: campaign.name,
      imageUrl: `/mock/mockup/${campaign.image}`,
    })),
  }),
);
