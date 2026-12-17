import CircleSpecialText from '@/assets/images/artwork/specialText/circle.svg';
import CustomSpecialText from '@/assets/images/artwork/specialText/custom.svg';
import DistortSpecialText from '@/assets/images/artwork/specialText/distort.svg';
import WaveSpecialText from '@/assets/images/artwork/specialText/wave.svg';
import CircleEffectSection from '@/components/artwork/editor/panels/text/CircleEffectSection';
import DistortEffectSection from '@/components/artwork/editor/panels/text/DistortEffectSection';
import WaveEffectSection from '@/components/artwork/editor/panels/text/WaveEffectSection';
import WrapEffectSection from '@/components/artwork/editor/panels/text/WrapEffectSection';
import type { BuiltinTextWarpUIByType } from './textWarpUI';

// The effect sections are read through getters: they load editor modules that may reach
// this set again, and a getter reads them once loaded rather than while this file runs.

/**
 * The editor half of the warp types core ships. Key order is the Special Text button order.
 */
export const BUILTIN_TEXT_WARP_UI = {
  wrap: {
    type: 'wrap',
    label: 'Wrap',
    Icon: CustomSpecialText,
    get EffectSection() {
      return WrapEffectSection;
    },
    panel: { style: 'full' },
  },
  distort: {
    type: 'distort',
    label: 'Distort',
    Icon: DistortSpecialText,
    get EffectSection() {
      return DistortEffectSection;
    },
    panel: { style: 'full' },
  },
  circle: {
    type: 'circle',
    label: 'Circle',
    Icon: CircleSpecialText,
    get EffectSection() {
      return CircleEffectSection;
    },
    panel: { style: 'full', withPattern: false },
  },
  wave: {
    type: 'wave',
    label: 'Wave',
    Icon: WaveSpecialText,
    get EffectSection() {
      return WaveEffectSection;
    },
    panel: { style: 'full' },
    editModel: 'live',
  },
} satisfies BuiltinTextWarpUIByType;
