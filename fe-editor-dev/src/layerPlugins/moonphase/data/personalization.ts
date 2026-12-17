import type {
  LayerOptionType,
  LayerPersonalization,
  PersonalizationFacet,
  PersonalizationOption,
  PersonalizationValueFacet,
  PersonalizationValues,
} from '@makeit-pod/core/artwork/plugin/api';
import { parseDmyDate, parseIsoDate } from './engine/moonphase-date';
import type { ArtworkMoonphaseLayer } from './schema';
import { findMoonStyle } from './styles';

// TODO(core): LayerOptionType has no DATE_PICKER yet.
const MOONPHASE_DATE_OPTION_TYPE = 'DATE_PICKER' as LayerOptionType;
export const MOONPHASE_STYLE_FACET = 'PERSONALIZATION_ASSETS' satisfies PersonalizationValueFacet;
// TODO(core): PersonalizationFacet has no PERSONALIZATION_ASSETS yet.
const MOONPHASE_STYLE_OPTION_FACET = MOONPHASE_STYLE_FACET as PersonalizationFacet;

export function buyerDateOf(values: PersonalizationValues): string | null {
  const value = values.BASELINE;
  const raw = value?.date ?? value?.text;
  return parseIsoDate(raw) ?? parseDmyDate(raw);
}

export const offersStyleChoice = (layer: ArtworkMoonphaseLayer) =>
  layer.moonphase.personalize.styleEnabled && layer.moonphase.personalize.styles.length > 1;

export const moonphasePersonalization: LayerPersonalization<ArtworkMoonphaseLayer> = {
  enabled: (layer) => layer.moonphase.personalize.enabled,
  options(layer) {
    const { moonphase } = layer;
    const options: PersonalizationOption[] = [];
    if (moonphase.personalize.dateEnabled) {
      options.push({ facet: 'BASELINE', type: MOONPHASE_DATE_OPTION_TYPE });
    }
    if (offersStyleChoice(layer)) {
      options.push({
        facet: MOONPHASE_STYLE_OPTION_FACET,
        type: 'IMAGE_SWATCH',
        swatches: moonphase.personalize.styles.flatMap((id) => {
          const style = findMoonStyle(moonphase, id);
          return style
            ? [{ value: style.id, label: style.name, image: style.thumbnail ?? undefined }]
            : [];
        }),
      });
    }
    return options;
  },
  apply(layer, values) {
    const { moonphase } = layer;
    const date = moonphase.personalize.dateEnabled ? buyerDateOf(values) : null;
    const id = values[MOONPHASE_STYLE_FACET]?.value;
    const style =
      offersStyleChoice(layer) &&
      typeof id === 'string' &&
      moonphase.personalize.styles.includes(id)
        ? id
        : moonphase.style;
    if ((!date || date === moonphase.date) && style === moonphase.style) return layer;
    return { ...layer, moonphase: { ...moonphase, date: date ?? moonphase.date, style } };
  },
};
