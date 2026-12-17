import type { Tutorial } from '@/interfaces/home.interface';

/**
 * Tutorial card size, from Figma 457:39691: 280x496 cards with a 24 gap.
 *
 * Kept here because three places need the same number — the card itself, the
 * YouTube promo card, and the carousel, which uses it to work out where a
 * slide starts. Change one and forget another, and the carousel snaps to the
 * wrong offset.
 */
export const TUTORIAL_CARD = { width: 280, gap: 24 } as const;

/**
 * Homepage illustration assets.
 *
 * Kept in one place because this set gets renamed in batches — PNG to WebP,
 * then Create Artwork split into separate layers. Spread across components,
 * every rename means hunting through files.
 */
export const HOME_IMAGE = {
  /** "Build your assets" step — nodes in the diagram. */
  artwork: '/images/home/artwork.png',
  detectedObject: '/images/home/detected-object.png',
  /** The 9 results in the "Output images" block. */
  outputs: Array.from({ length: 9 }, (_, i) => `/images/home/output-${i + 1}.png`),

  /** "Create Artwork" step — one file per layer, see CreateArtworkIllustration. */
  artworkLayer: (name: string) => `/images/home/artwork-${name}.webp`,

  createMockup: '/images/home/step-create-mockup.webp',
  campaignWindow: '/images/home/campaign-window.webp',
  campaignTurbanPopover: '/images/home/campaign-turban-popover.webp',
  manageOrders: '/images/home/step-manage-orders.webp',

  /** Decorative glow in the "Enable app embed" banner. */
  embedGlow: '/images/home/embed-glow.webp',

  youtubePromo: '/images/home/youtube-promo.png',
} as const;

/**
 * MakeIt's YouTube handle, e.g. '@makeit'.
 *
 * Not known yet — marketing has to supply it. Left empty the card still opens,
 * it just lands on the YouTube homepage, which beats guessing a handle and
 * sending people to a 404.
 */
const YOUTUBE_HANDLE = '';

/**
 * The card opens the channel's Shorts tab in a new tab: vertical video, which
 * matches the 9:16 cards here. Swap '/shorts' for '/playlists' if needed.
 */
export const YOUTUBE_CHANNEL_URL = YOUTUBE_HANDLE
  ? `https://www.youtube.com/${YOUTUBE_HANDLE}/shorts`
  : 'https://www.youtube.com/';

export const TUTORIALS: Tutorial[] = [
  {
    id: 'getting-started',
    title: 'Getting started with MakeIt',
    description:
      'Learn the basics of indexing. Discover what an index does, how it enhances search, and some key functionalities.',
    thumbnail: '/images/home/tutorial-1.png',
    duration: '2 mins',
  },
  {
    id: 'organize-assets',
    title: 'Organize assets effectively',
    description:
      'Learn the basics of indexing. Discover what an index does, how it enhances search, and some key functionalities.',
    thumbnail: '/images/home/tutorial-2.png',
    duration: '2 mins',
  },
  {
    id: 'arrange-layers',
    title: 'Arrange layers',
    description:
      'Learn the basics of indexing. Discover what an index does, how it enhances search, and some key functionalities.',
    thumbnail: '/images/home/tutorial-3.png',
    duration: '2 mins',
  },
];
