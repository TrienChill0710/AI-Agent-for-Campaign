import type { ArtworkTextWarpUI } from '@/components/artwork/editor/textWarps/textWarpUI';
import BulgeEffectSection from './BulgeEffectSection';
import BulgeSpecialTextIcon from './BulgeSpecialTextIcon';

/** The editor half of the Bulge warp, composed in `components/artwork/editor/textWarpKinds`. */
export const acmeBulgeWarpUI = {
  type: 'acme.bulge',
  label: 'Bulge',
  Icon: BulgeSpecialTextIcon,
  EffectSection: BulgeEffectSection,
} satisfies ArtworkTextWarpUI<'acme.bulge'>;
