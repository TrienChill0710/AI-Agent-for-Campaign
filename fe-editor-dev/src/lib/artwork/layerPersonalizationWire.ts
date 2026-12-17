/**
 * A kind's `personalize` block on the wire: each field of the block and the flat `config`
 * key core writes it under. `enabled` is the master switch; every other field is a setting.
 *
 * Core flattens the block into `config`; the API wants it on the layer's own
 * `personalization` field ("Personalization settings must be provided on
 * layer.personalization"), so the save lifts it there and the load lowers it back into
 * `config` before core reads the layer.
 */
export type PersonalizeWireKeys = { readonly enabled: string } & {
  readonly [field: string]: string;
};

/** The layer-level `personalization` the backend keeps apart from the design `config`. */
export interface LayerPersonalizationWire {
  enabled: boolean;
  settings?: Record<string, unknown>;
}

/** A layer DTO as sent or returned: the fields the personalize mapping reads. */
export type WireLayer = {
  type?: string;
  config?: Record<string, unknown> | null;
  personalization?: unknown;
};

const MASTER_SWITCH = 'enabled';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Moves the `personalize` fields core flattened into `config` onto `personalization`. Sent
 * whole once lifted, `enabled: false` included: an omitted field would keep the value saved
 * before. A config without the master switch is left as is.
 */
export function liftPersonalizationFromConfig<T extends WireLayer>(
  dto: T,
  keys: PersonalizeWireKeys,
): T {
  const config = dto.config;
  if (!config || typeof config[keys.enabled] !== 'boolean') return dto;

  const rest = { ...config };
  const settings: Record<string, unknown> = {};
  for (const [field, wireKey] of Object.entries(keys)) {
    if (!(wireKey in rest)) continue;
    if (field !== MASTER_SWITCH) settings[field] = rest[wireKey];
    delete rest[wireKey];
  }
  const personalization: LayerPersonalizationWire = {
    enabled: config[keys.enabled] === true,
    ...(Object.keys(settings).length > 0 ? { settings } : {}),
  };
  return { ...dto, config: rest, personalization };
}

/**
 * The inverse of {@link liftPersonalizationFromConfig} for a layer the backend returned:
 * writes its `personalization` back into `config` under the keys core reads, over any
 * stale copy. A layer without the field (saved before the move) keeps its `config`.
 */
export function lowerPersonalizationIntoConfig<T extends WireLayer>(
  layer: T,
  keys: PersonalizeWireKeys,
): T {
  const saved = layer.personalization;
  if (!isRecord(saved) || typeof saved.enabled !== 'boolean') return layer;
  const settings = isRecord(saved.settings) ? saved.settings : {};
  const lowered: Record<string, unknown> = { [keys.enabled]: saved.enabled };
  for (const [field, wireKey] of Object.entries(keys)) {
    if (field !== MASTER_SWITCH && field in settings) lowered[wireKey] = settings[field];
  }
  return { ...layer, config: { ...(layer.config ?? {}), ...lowered } };
}
