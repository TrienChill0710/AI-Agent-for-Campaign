import podAssets from '@/assets/images/fiora-integration/pod-assets.webp';
import scaleWinners from '@/assets/images/fiora-integration/scale-winners.webp';
import unlimitedPersonalization from '@/assets/images/fiora-integration/unlimited-personalization.webp';

/** Fiora home — "Open Fiora". */
export const FIORA_APP_URL = process.env.NEXT_PUBLIC_FIORA_URL || 'https://fiora.design';

/** "Learn more" of the intro block — TODO(PO): official article. */
export const FIORA_LEARN_MORE_URL = FIORA_APP_URL;

/** Intro block when Not connected (spec P05 §4.1, Figma 364:15366). */
export const FIORA_INTRO_CARDS = [
  {
    title: ['Unlimited', 'Personalization'],
    description:
      'Turn creative ideas into ready-to-use personalization scenarios with Fiora Flows and Plugins.',
    image: unlimitedPersonalization,
    tone: 'primary',
  },
  {
    title: ['POD Assets', 'in Minutes'],
    description: 'Turn creative ideas into production-ready assets for products and campaigns.',
    image: podAssets,
    tone: 'info',
  },
  {
    title: ['Create Smarter.', 'Scale Winners.'],
    description:
      'Accelerate idea creation, find winning concepts, and scale your best-performing products.',
    image: scaleWinners,
    tone: 'success',
  },
] as const;

export const FIORA_OAUTH_CALLBACK_PATH = '/integrations/fiora/callback';

/** be-editor error code: the Fiora grant is gone, the shop has to Connect again. */
export const FIORA_REAUTH_REQUIRED = 'FIORA_REAUTH_REQUIRED';

/** Query key of `GET /api/fiora/connection`; invalidate it whenever the link may have changed. */
export const FIORA_CONNECTION_QUERY_KEY = ['fiora-connection'] as const;

/**
 * Figures of the Setting → Integration cards (spec P05 §4.2, §5) shown until be-editor's
 * `GET /api/fiora/connection` passes Fiora's own figures through: nothing spent yet, the
 * first-link bonus (IN-05) and the Free plan.
 */
export const DEFAULT_FIORA_FIGURES = {
  credits: { spent: 0, total: 0 },
  trialBonus: 'granted' as const,
  trialBonusCredits: 100,
  plan: { name: 'Free', priceCents: 0 },
};
