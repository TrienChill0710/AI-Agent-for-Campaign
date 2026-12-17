import {
  type ArtworkLayerApiLayer,
  asRecord,
  clampOpacity,
  parseTransform,
} from '@makeit-pod/core/artwork/plugin/api';
import { settleMoonphaseConfig } from './commands';
import {
  createDefaultMoonphaseLayer,
  DEFAULT_MOONPHASE_DATE,
  defaultMoonphaseConfig,
  generateMoonphaseLayerId,
  UNTITLED_STYLE_NAME,
} from './defaults';
import { MOON_PHASE_COUNT, parseIsoDate } from './engine/moonphase-date';
import type {
  ArtworkMoonphaseLayer,
  MoonphaseConfig,
  MoonphaseCustomStyle,
  MoonphaseImage,
} from './schema';
import { isBuiltInStyleId } from './styles';

const MAX_SRC = 2048;
const MAX_NAME = 255;
const MAX_CUSTOM_STYLES = 100;

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.slice(0, max) : '';

const size = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 100_000
    ? value
    : undefined;

function parseImage(value: unknown): MoonphaseImage | null {
  const raw = asRecord(value);
  const { src } = raw;
  if (typeof src !== 'string' || !src || src.length > MAX_SRC) return null;
  const width = size(raw.width);
  const height = size(raw.height);
  const name = text(raw.name, MAX_NAME);
  return {
    src,
    ...(width && height ? { width, height } : {}),
    ...(name ? { name } : {}),
  };
}

function parseCustomStyle(value: unknown): MoonphaseCustomStyle | null {
  const raw = asRecord(value);
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, MAX_NAME) : '';
  if (!id || isBuiltInStyleId(id)) return null;
  const images = (Array.isArray(raw.images) ? raw.images : [])
    .map(parseImage)
    .filter((image): image is MoonphaseImage => image !== null)
    .slice(0, MOON_PHASE_COUNT);
  return { id, name: text(raw.name, MAX_NAME) || UNTITLED_STYLE_NAME, images };
}

export function parseMoonphaseConfig(value: unknown): MoonphaseConfig {
  const raw = asRecord(value);
  const fallback = defaultMoonphaseConfig();
  const personalize = asRecord(raw.personalize);
  const seen = new Set<string>();
  const customStyles = (Array.isArray(raw.customStyles) ? raw.customStyles : [])
    .map(parseCustomStyle)
    .filter((style): style is MoonphaseCustomStyle => {
      if (!style || seen.has(style.id)) return false;
      seen.add(style.id);
      return true;
    })
    .slice(0, MAX_CUSTOM_STYLES);
  const styles = Array.isArray(personalize.styles)
    ? personalize.styles.filter((id): id is string => typeof id === 'string')
    : fallback.personalize.styles;
  return settleMoonphaseConfig({
    date: parseIsoDate(raw.date) ?? DEFAULT_MOONPHASE_DATE,
    style: typeof raw.style === 'string' ? raw.style : fallback.style,
    customStyles,
    personalize: {
      enabled: true,
      dateEnabled: personalize.dateEnabled !== false,
      styleEnabled: personalize.styleEnabled !== false,
      styles,
    },
  });
}

export function normalizeArtworkMoonphaseLayer(layer: ArtworkLayerApiLayer): ArtworkMoonphaseLayer {
  const config = (layer.config ?? {}) as Record<string, unknown>;
  const id = generateMoonphaseLayerId('id' in layer ? layer.id : undefined);
  const defaults = createDefaultMoonphaseLayer({
    id,
    x: layer.xCoordinate ?? 0,
    y: layer.yCoordinate ?? 0,
    zCoordinate: layer.zCoordinate ?? 1,
  });

  return {
    ...defaults,
    serverId: 'id' in layer && typeof layer.id === 'number' ? layer.id : undefined,
    assetId: layer.assetId,
    name: typeof config.name === 'string' ? config.name : defaults.name,
    width: layer.width ?? defaults.width,
    height: layer.height ?? defaults.height,
    rotation: layer.rotation ?? defaults.rotation,
    opacity: clampOpacity(layer.opacity, defaults.opacity),
    transform: parseTransform(config.transform, defaults.transform),
    moonphase: parseMoonphaseConfig(config.moonphase),
  };
}
