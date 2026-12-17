import type { LayerCampaign } from '@/lib/artwork/layerCampaign';
import { FULL_MOON_INDEX } from './engine/moonphase-date';
import { builtInPhaseSrc, isBuiltInStyleId } from './styles';

const MOONPHASE_STYLE_CAPABILITY = 'MOON_PHASE_STYLE';

export const moonphaseCampaign: LayerCampaign = {
  optionItemThumbnail: (capability, value) =>
    capability === MOONPHASE_STYLE_CAPABILITY && isBuiltInStyleId(value)
      ? builtInPhaseSrc(value, FULL_MOON_INDEX)
      : undefined,
};
