import { FULL_MOON_INDEX, MOON_PHASE_COUNT } from './engine/moonphase-date';
import type { MoonphaseConfig, MoonphaseCustomStyle } from './schema';

export enum MoonStyleId {
  LIGHT = 'light-moon',
  BLOOD = 'blood-moon',
  GOLDEN = 'golden-glow',
  ROSE = 'rose-moon',
  INK = 'ink-stamp',
}

export interface MoonStyle {
  id: string;
  name: string;
  builtIn: boolean;
  phases: (string | null)[];
  thumbnail: string | null;
  complete: boolean;
}

const BUILT_IN_NAMES: Record<MoonStyleId, string> = {
  [MoonStyleId.LIGHT]: 'Light Moon',
  [MoonStyleId.BLOOD]: 'Blood Moon',
  [MoonStyleId.GOLDEN]: 'Golden Glow',
  [MoonStyleId.ROSE]: 'Rose Moon',
  [MoonStyleId.INK]: 'Ink Stamp',
};

export const builtInPhaseSrc = (id: MoonStyleId, index: number) =>
  `/images/moonphase/styles/${id}/${index + 1}.webp`;

export const builtInPhasePath = (id: MoonStyleId, index: number) =>
  `media/moonphase/styles/${id}/${index + 1}.webp`;

const BUILT_IN_STYLES: readonly MoonStyle[] = Object.values(MoonStyleId).map((id) => {
  const phases = Array.from({ length: MOON_PHASE_COUNT }, (_, index) => builtInPhaseSrc(id, index));
  return {
    id,
    name: BUILT_IN_NAMES[id],
    builtIn: true,
    phases,
    thumbnail: phases[FULL_MOON_INDEX],
    complete: true,
  };
});

export const isBuiltInStyleId = (id: string): id is MoonStyleId =>
  (Object.values(MoonStyleId) as string[]).includes(id);

export function customMoonStyle(style: MoonphaseCustomStyle): MoonStyle {
  const phases = Array.from(
    { length: MOON_PHASE_COUNT },
    (_, index) => style.images[index]?.src ?? null,
  );
  return {
    id: style.id,
    name: style.name,
    builtIn: false,
    phases,
    thumbnail: phases[FULL_MOON_INDEX] ?? style.images[0]?.src ?? null,
    complete: style.images.length === MOON_PHASE_COUNT,
  };
}

export const listMoonStyles = (config: Pick<MoonphaseConfig, 'customStyles'>): MoonStyle[] => [
  ...BUILT_IN_STYLES,
  ...config.customStyles.map(customMoonStyle),
];

export function findMoonStyle(
  config: Pick<MoonphaseConfig, 'customStyles'>,
  id: string,
): MoonStyle | undefined {
  return listMoonStyles(config).find((style) => style.id === id);
}

export const isUsableStyle = (config: Pick<MoonphaseConfig, 'customStyles'>, id: string) =>
  findMoonStyle(config, id)?.complete === true;
