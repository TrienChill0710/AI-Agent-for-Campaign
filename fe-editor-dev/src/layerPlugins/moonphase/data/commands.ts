import { MOON_PHASE_COUNT } from './engine/moonphase-date';
import type {
  ArtworkMoonphaseLayer,
  MoonphaseConfig,
  MoonphaseCustomStyle,
  MoonphaseImage,
  MoonphasePersonalize,
} from './schema';
import { isUsableStyle, listMoonStyles, MoonStyleId } from './styles';

type Config = MoonphaseConfig;

const withConfig = (layer: ArtworkMoonphaseLayer, config: Config): ArtworkMoonphaseLayer => ({
  ...layer,
  moonphase: config,
});

function settle(config: Config): Config {
  const ticked = listMoonStyles(config)
    .filter((style) => style.complete && config.personalize.styles.includes(style.id))
    .map((style) => style.id);
  const styles = ticked.length ? ticked : [MoonStyleId.LIGHT];
  const style = styles.includes(config.style) ? config.style : styles[0];
  const { dateEnabled, styleEnabled } = config.personalize;
  return {
    ...config,
    style,
    personalize: { ...config.personalize, enabled: dateEnabled || styleEnabled, styles },
  };
}

export function patchMoonphaseDate(
  layer: ArtworkMoonphaseLayer,
  date: string,
): ArtworkMoonphaseLayer {
  return withConfig(layer, { ...layer.moonphase, date });
}

export function patchMoonphasePersonalize(
  layer: ArtworkMoonphaseLayer,
  patch: Partial<Pick<MoonphasePersonalize, 'dateEnabled' | 'styleEnabled'>>,
): ArtworkMoonphaseLayer {
  const { moonphase } = layer;
  return withConfig(
    layer,
    settle({ ...moonphase, personalize: { ...moonphase.personalize, ...patch } }),
  );
}

export function toggleMoonphaseStyle(
  layer: ArtworkMoonphaseLayer,
  id: string,
): ArtworkMoonphaseLayer {
  const { moonphase } = layer;
  const { styles } = moonphase.personalize;
  if (styles.includes(id)) {
    if (styles.length <= 1) return layer;
    const rest = styles.filter((style) => style !== id);
    return withConfig(
      layer,
      settle({ ...moonphase, personalize: { ...moonphase.personalize, styles: rest } }),
    );
  }
  if (!isUsableStyle(moonphase, id)) return layer;
  return withConfig(
    layer,
    settle({ ...moonphase, personalize: { ...moonphase.personalize, styles: [...styles, id] } }),
  );
}

export function setMoonphaseStyle(layer: ArtworkMoonphaseLayer, id: string): ArtworkMoonphaseLayer {
  const { moonphase } = layer;
  if (!moonphase.personalize.styles.includes(id) || moonphase.style === id) return layer;
  return withConfig(layer, { ...moonphase, style: id });
}

export function addMoonphaseCustomStyle(
  layer: ArtworkMoonphaseLayer,
  style: MoonphaseCustomStyle,
): ArtworkMoonphaseLayer {
  const { moonphase } = layer;
  return withConfig(
    layer,
    settle({
      ...moonphase,
      customStyles: [
        ...moonphase.customStyles,
        { ...style, images: style.images.slice(0, MOON_PHASE_COUNT) },
      ],
    }),
  );
}

export function updateMoonphaseCustomStyle(
  layer: ArtworkMoonphaseLayer,
  id: string,
  update: (style: MoonphaseCustomStyle) => MoonphaseCustomStyle,
): ArtworkMoonphaseLayer {
  const { moonphase } = layer;
  if (!moonphase.customStyles.some((style) => style.id === id)) return layer;
  return withConfig(
    layer,
    settle({
      ...moonphase,
      customStyles: moonphase.customStyles.map((style) => {
        if (style.id !== id) return style;
        const next = update(style);
        return { ...next, images: next.images.slice(0, MOON_PHASE_COUNT) };
      }),
    }),
  );
}

export function removeMoonphaseCustomStyle(
  layer: ArtworkMoonphaseLayer,
  id: string,
): ArtworkMoonphaseLayer {
  const { moonphase } = layer;
  return withConfig(
    layer,
    settle({
      ...moonphase,
      customStyles: moonphase.customStyles.filter((style) => style.id !== id),
      personalize: {
        ...moonphase.personalize,
        styles: moonphase.personalize.styles.filter((style) => style !== id),
      },
    }),
  );
}

export const renameCustomStyle = (style: MoonphaseCustomStyle, name: string) => ({
  ...style,
  name,
});

export const appendCustomPhases = (style: MoonphaseCustomStyle, images: MoonphaseImage[]) => ({
  ...style,
  images: [...style.images, ...images],
});

export const removeCustomPhase = (style: MoonphaseCustomStyle, index: number) => ({
  ...style,
  images: style.images.filter((_, at) => at !== index),
});

export function moveCustomPhase(
  style: MoonphaseCustomStyle,
  from: number,
  to: number,
): MoonphaseCustomStyle {
  if (from === to || from < 0 || from >= style.images.length) return style;
  const images = [...style.images];
  const [moved] = images.splice(from, 1);
  images.splice(Math.max(0, Math.min(to, images.length)), 0, moved);
  return { ...style, images };
}

export { settle as settleMoonphaseConfig };
