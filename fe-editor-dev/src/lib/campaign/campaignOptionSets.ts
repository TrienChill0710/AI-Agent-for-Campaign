import { normalizeHex } from '@/lib/editor/color';
import { personalizationFontFamilyOf } from '@makeit-pod/core/artwork/layers/personalization';
import { createCondition } from '@makeit-pod/core/personalization/conditions/conditions';
import type {
  ConditionLogic,
  ConditionOperator,
  OptionCondition,
} from '@makeit-pod/core/personalization/conditions/types';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type {
  CampaignOption,
  OptionAssetReference,
  OptionOrigin,
  OptionSettings,
  OptionSourceBinding,
  OptionType,
  OptionValue,
  SavedOptionTemplate,
} from '@makeit-pod/core/personalization/options/types';
import { generateId } from '@makeit-pod/core/shared/id';
import { campaignOptionItemThumbnail } from '@/lib/artwork/layerSet';
import type { OptionScenario } from '@/types/campaign.types';
import type {
  CampaignDetailDto,
  CampaignOptionClientRefMappingDto,
  CampaignOptionEntityRefDto,
  CampaignOptionItemSelectionDto,
  CampaignOptionRuleResponseDto,
  CampaignOptionRuleSelectionDto,
  CampaignOptionSetSelectionDto,
  CampaignScenarioDraftResponseDto,
  CampaignOptionAssetColorDto,
  DefaultOptionSetResponseDto,
  LogicOperator,
  MediaResponseDto,
  OptionOrigin as ApiOptionOrigin,
  OptionRuleAction,
  OptionRuleOperator,
  OptionSourceBindingDto,
  OptionTemplateOptionInputDto,
  OptionTemplateResponseDto,
  OptionType as ApiOptionType,
  ScenarioApplyDto,
  UpdateCampaignDto,
} from '@/lib/api/types.gen';

export const OPTION_TYPE_TO_API: Record<OptionType, ApiOptionType> = {
  text_input: 'TEXT_INPUT',
  text_area: 'TEXT_AREA',
  dropdown: 'DROPDOWN',
  dropdown_swatch: 'DROPDOWN_SWATCH',
  image_vector_swatch: 'IMAGE_SWATCH',
  text_swatch: 'TEXT_SWATCH',
  image_upload: 'IMAGE_UPLOAD',
  vector_upload: 'VECTOR_UPLOAD',
};

const API_TO_OPTION_TYPE = Object.fromEntries(
  Object.entries(OPTION_TYPE_TO_API).map(([key, value]) => [value, key]),
) as Record<ApiOptionType, OptionType>;

export const optionTypeFromApi = (type: ApiOptionType | null | undefined): OptionType =>
  (type ? API_TO_OPTION_TYPE[type] : undefined) ?? 'text_input';

export const isDatePickerOption = (option: Pick<CampaignOption, 'unmappedApiType'>): boolean =>
  option.unmappedApiType === 'DATE_PICKER';

/** `YYYY-MM-DD` the artwork gives a date picker option, or null. */
export function datePickerDefaultOf(option: Pick<CampaignOption, 'settings'>): string | null {
  const value = option.settings.externalSettings?.defaultValue;
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export const OPTION_ORIGIN_TO_API: Record<OptionOrigin, ApiOptionOrigin> = {
  default: 'DEFAULT',
  personalize: 'PERSONALIZE',
  custom: 'CUSTOM',
};

const API_TO_OPTION_ORIGIN = Object.fromEntries(
  Object.entries(OPTION_ORIGIN_TO_API).map(([key, value]) => [value, key]),
) as Record<ApiOptionOrigin, OptionOrigin>;

export const optionOriginOf = (option: Pick<CampaignOption, 'origin'>): OptionOrigin =>
  option.origin ?? 'custom';

export const canEditOptionValues = (option: Pick<CampaignOption, 'origin'>): boolean =>
  optionOriginOf(option) !== 'personalize';

export const isSourceOptionValue = (
  value: Pick<OptionValue, 'sourceLayoutId' | 'sourceCollectionId' | 'assetReference'>,
): boolean =>
  value.sourceLayoutId != null || value.sourceCollectionId != null || value.assetReference != null;

export const isDesignOptionValue = (
  value: Pick<OptionValue, 'mediaUrl' | 'sourceLayoutId' | 'sourceCollectionId' | 'assetReference'>,
): boolean => value.mediaUrl != null || isSourceOptionValue(value);

export const LAYOUTS_ELEMENT_ID = 'layouts';

export const elementIdOfLayer = (
  sharedLayerId: string | null | undefined,
  layerId: number | string | null | undefined,
): string | null => sharedLayerId ?? (layerId == null ? null : String(layerId));

const elementIdOfBinding = (binding: OptionSourceBinding | null | undefined): string | null => {
  if (!binding) return null;
  if (binding.kind === 'ARTWORK_LAYOUTS') return LAYOUTS_ELEMENT_ID;
  const target = binding.target;
  if (!target) return null;
  return target.kind === 'SHARED_LAYER' ? target.sharedLayerId : String(target.layerId);
};

const SET_ID_PREFIX = 'set-';
const ITEM_ID_PREFIX = 'item-';

export const optionSetClientId = (id: number) => `${SET_ID_PREFIX}${id}`;
export const optionItemClientId = (id: number) => `${ITEM_ID_PREFIX}${id}`;

/** Client ids of options and values the server saved, mapped to their server-based ids. */
export interface OptionServerIds {
  sets: Readonly<Record<string, string>>;
  items: Readonly<Record<string, string>>;
}

export const NO_OPTION_SERVER_IDS: OptionServerIds = { sets: {}, items: {} };

/** `ids` plus the ids a save response gave to the options sent with a client ref. */
export function mergeOptionServerIds(
  ids: OptionServerIds,
  mapping: CampaignOptionClientRefMappingDto | null | undefined,
): OptionServerIds {
  if (!mapping) return ids;
  return {
    sets: {
      ...ids.sets,
      ...Object.fromEntries(
        mapping.optionSets.map((ref) => [ref.clientRef, optionSetClientId(ref.id)]),
      ),
    },
    items: {
      ...ids.items,
      ...Object.fromEntries(
        mapping.optionItems.map((ref) => [ref.clientRef, optionItemClientId(ref.id)]),
      ),
    },
  };
}

/**
 * `options` with the server ids of options and values already saved with a client ref, in
 * their ids and in the conditions and default value that refer to them. A later save then
 * updates them instead of sending them again as new. Returns `options` when nothing changes.
 */
export function withOptionServerIds(
  options: CampaignOption[],
  ids: OptionServerIds,
): CampaignOption[] {
  const setId = (id: string) => ids.sets[id] ?? id;
  const itemId = (id: string) => ids.items[id] ?? id;
  let changed = false;
  const next = options.map((option) => {
    const values = option.settings.values.map((entry) =>
      itemId(entry.id) === entry.id ? entry : { ...entry, id: itemId(entry.id) },
    );
    const defaultValueId = option.settings.defaultValueId;
    const conditions = option.conditions?.map((entry) => {
      const optionId = entry.optionId == null ? null : setId(entry.optionId);
      const valueIds = entry.valueIds.map(itemId);
      return optionId === entry.optionId &&
        valueIds.every((id, index) => id === entry.valueIds[index])
        ? entry
        : { ...entry, optionId, valueIds };
    });
    const isSame =
      setId(option.id) === option.id &&
      values.every((entry, index) => entry === option.settings.values[index]) &&
      (defaultValueId == null || itemId(defaultValueId) === defaultValueId) &&
      (conditions ?? []).every((entry, index) => entry === option.conditions?.[index]);
    if (isSame) return option;
    changed = true;
    return {
      ...option,
      id: setId(option.id),
      settings: {
        ...option.settings,
        values,
        defaultValueId: defaultValueId == null ? defaultValueId : itemId(defaultValueId),
      },
      ...(conditions ? { conditions } : {}),
    };
  });
  return changed ? next : options;
}

const parseServerId = (value: string, prefix: string): number | null => {
  if (!value.startsWith(prefix)) return null;
  const parsed = Number(value.slice(prefix.length));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const toRef = (value: string, prefix: string): CampaignOptionEntityRefDto => {
  const id = parseServerId(value, prefix);
  return id == null ? { clientRef: value } : { id };
};

const toSetRef = (optionId: string) => toRef(optionId, SET_ID_PREFIX);
const toItemRef = (valueId: string) => toRef(valueId, ITEM_ID_PREFIX);

const fromRef = (ref: CampaignOptionEntityRefDto | undefined, prefix: string): string | null =>
  ref?.id != null ? `${prefix}${ref.id}` : (ref?.clientRef ?? null);

type RawSettings = Record<string, unknown> | null | undefined;

const SETTINGS_META_KEYS = new Set([
  'defaultValueIndex',
  'sourceElementId',
  'templateId',
  'initialImageKey',
]);

export function toApiOptionSettings(option: CampaignOption): Record<string, unknown> {
  const {
    values,
    defaultValueId,
    isUploadingInitialImage,
    initialImage,
    initialImageKey,
    externalSettings,
    ...rest
  } = option.settings;
  const defaultValueIndex = defaultValueId
    ? values.findIndex((value) => value.id === defaultValueId)
    : -1;
  return {
    ...externalSettings,
    ...rest,
    initialImage: initialImageKey ?? initialImage,
    initialImageKey: initialImageKey ?? null,
    defaultValueIndex: defaultValueIndex >= 0 ? defaultValueIndex : null,
    sourceElementId: option.sourceElementId ?? null,
    templateId: option.templateId ?? null,
  };
}

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

export function fromApiOptionSettings(
  type: OptionType,
  raw: RawSettings,
  values: OptionValue[],
): OptionSettings {
  const defaults = createOptionSettings(type);
  const settings: Record<string, unknown> = { ...defaults, values };
  if (!raw) return settings as unknown as OptionSettings;

  const knownKeys = new Set<string>(Object.keys(defaults));
  for (const key of Object.keys(defaults) as Array<keyof OptionSettings>) {
    if (key === 'values' || key === 'defaultValueId' || key === 'isUploadingInitialImage') continue;
    const fallback = defaults[key];
    const value = raw[key];
    if (value === undefined) continue;
    if (key === 'restriction' || key === 'initialImage') {
      if (isNullableString(value)) settings[key] = value;
      continue;
    }
    if (typeof value === typeof fallback) settings[key] = value;
  }
  if (isNullableString(raw.initialImageKey)) settings.initialImageKey = raw.initialImageKey;

  const external = Object.fromEntries(
    Object.entries(raw).filter(([key]) => !knownKeys.has(key) && !SETTINGS_META_KEYS.has(key)),
  );
  if (Object.keys(external).length > 0) settings.externalSettings = external;

  const defaultValueIndex = raw.defaultValueIndex;
  settings.defaultValueId =
    typeof defaultValueIndex === 'number' ? (values[defaultValueIndex]?.id ?? null) : null;
  return settings as unknown as OptionSettings;
}

const toApiItems = (
  values: OptionValue[],
  sharedLayerId?: string | null,
): CampaignOptionItemSelectionDto[] =>
  values.map((value, index) => ({
    ...toItemRef(value.id),
    name: value.label,
    value: value.value === undefined ? value.label : value.value,
    position: index,
    isVisible: !value.hidden,
    thumbnailMediaId: value.thumbnailMediaId ?? null,
    ...(sharedLayerId === undefined ? {} : { sharedLayerId }),
    ...(value.sourceLayoutId === undefined ? {} : { sourceLayoutId: value.sourceLayoutId }),
    ...(value.sourceCollectionId === undefined
      ? {}
      : { sourceCollectionId: value.sourceCollectionId }),
    ...(value.assetReference === undefined ? {} : { assetReference: value.assetReference }),
  }));

const isConditionComplete = (condition: OptionCondition) => {
  if (!condition.optionId || !condition.operator) return false;
  if (condition.operator === 'is_any_of' || condition.operator === 'is_none_of') {
    return condition.valueIds.length > 0;
  }
  if (condition.operator === 'has_at_least' || condition.operator === 'has_exactly') {
    return condition.value.trim() !== '';
  }
  return true;
};

const SET_OPERATORS: Partial<Record<ConditionOperator, OptionRuleOperator>> = {
  equals: 'TEXT_EQUALS',
  has_at_least: 'TEXT_LENGTH_AT_LEAST',
  has_exactly: 'TEXT_LENGTH_EQUALS',
  has_upload: 'UPLOAD_PRESENT',
  has_no_upload: 'UPLOAD_ABSENT',
};

const RULE_OPERATORS: Partial<Record<OptionRuleOperator, ConditionOperator>> = {
  TEXT_EQUALS: 'equals',
  TEXT_LENGTH_AT_LEAST: 'has_at_least',
  TEXT_LENGTH_EQUALS: 'has_exactly',
  UPLOAD_PRESENT: 'has_upload',
  UPLOAD_ABSENT: 'has_no_upload',
};

function toApiRules(options: CampaignOption[]): CampaignOptionRuleSelectionDto[] {
  const rules: CampaignOptionRuleSelectionDto[] = [];
  for (const option of options) {
    const conditions = (option.conditions ?? []).filter(isConditionComplete);
    if (conditions.length === 0) continue;
    const logicOperator = option.conditionLogic === 'or' ? 'OR' : 'AND';
    const targetOptionSetRef = toSetRef(option.id);

    conditions.forEach((condition, priority) => {
      const source = options.find((item) => item.id === condition.optionId);
      if (!source || !condition.operator) return;
      const base = { targetOptionSetRef, logicOperator, priority } as const;

      if (condition.operator === 'is_any_of' || condition.operator === 'is_none_of') {
        const action = condition.operator === 'is_any_of' ? 'SHOW_OPTION' : 'HIDE_OPTION';
        for (const valueId of condition.valueIds) {
          rules.push({
            ...base,
            sourceOptionItemRef: toItemRef(valueId),
            operator: 'ITEM_EQUALS',
            comparisonValue: null,
            action,
          });
        }
        return;
      }

      const operator = SET_OPERATORS[condition.operator];
      if (!operator) return;
      const isLength = operator === 'TEXT_LENGTH_AT_LEAST' || operator === 'TEXT_LENGTH_EQUALS';
      rules.push({
        ...base,
        sourceOptionSetRef: toSetRef(source.id),
        operator,
        comparisonValue:
          operator === 'TEXT_EQUALS' ? condition.value : isLength ? Number(condition.value) : null,
        action: 'SHOW_OPTION',
      });
    });
  }
  return rules;
}

export function buildCampaignStep3Request(
  options: CampaignOption[],
  scenarioApply?: ScenarioApplyDto,
): UpdateCampaignDto {
  return {
    optionSets: options.map((option, position): CampaignOptionSetSelectionDto => {
      const origin = optionOriginOf(option);
      const isCustom = origin === 'custom';
      return {
        ...toSetRef(option.id),
        ...(option.pageId === undefined ? {} : { pageId: option.pageId }),
        ...(option.capability === undefined ? {} : { capability: option.capability }),
        name: option.label,
        type:
          option.unmappedApiType === undefined
            ? OPTION_TYPE_TO_API[option.type]
            : option.unmappedApiType,
        origin: OPTION_ORIGIN_TO_API[origin],
        ...(isCustom ? {} : { layoutId: option.sourceLayoutId ?? null }),
        ...(isCustom || option.sourceBinding === undefined
          ? {}
          : { sourceBinding: option.sourceBinding as OptionSourceBindingDto | null }),
        position,
        settings: toApiOptionSettings(option),
        optionItems: toApiItems(
          option.settings.values,
          isCustom ? undefined : (option.sourceSharedLayerId ?? null),
        ),
      };
    }),
    optionRules: toApiRules(options),
    ...(scenarioApply ? { scenarioApply } : {}),
  };
}

interface OptionRuleLike {
  targetId: string;
  sourceItemId: string | null;
  sourceSetId: string | null;
  operator: OptionRuleOperator;
  comparisonValue: string | number | null;
  logicOperator: LogicOperator | null;
  action: OptionRuleAction;
  priority: number;
}

const fromResponseRule = (rule: CampaignOptionRuleResponseDto): OptionRuleLike => ({
  targetId: optionSetClientId(rule.targetOptionSetId),
  sourceItemId:
    rule.sourceOptionItemId == null ? null : optionItemClientId(rule.sourceOptionItemId),
  sourceSetId: rule.sourceOptionSetId == null ? null : optionSetClientId(rule.sourceOptionSetId),
  operator: rule.operator,
  comparisonValue: rule.comparisonValue ?? null,
  logicOperator: rule.logicOperator ?? null,
  action: rule.action,
  priority: rule.priority,
});

const fromSelectionRule = (
  rule: CampaignOptionRuleSelectionDto,
  index: number,
): OptionRuleLike | null => {
  const targetId = fromRef(rule.targetOptionSetRef, SET_ID_PREFIX);
  if (!targetId) return null;
  return {
    targetId,
    sourceItemId: fromRef(rule.sourceOptionItemRef, ITEM_ID_PREFIX),
    sourceSetId: fromRef(rule.sourceOptionSetRef, SET_ID_PREFIX),
    operator: rule.operator ?? 'ITEM_EQUALS',
    comparisonValue: rule.comparisonValue ?? null,
    logicOperator: rule.logicOperator ?? null,
    action: rule.action,
    priority: rule.priority ?? index,
  };
};

function conditionsFromRules(
  targetId: string,
  rules: OptionRuleLike[],
  options: CampaignOption[],
): { conditions: OptionCondition[]; conditionLogic: ConditionLogic } {
  const targetRules = rules
    .filter((rule) => rule.targetId === targetId)
    .sort((a, b) => a.priority - b.priority);
  const conditions: OptionCondition[] = [];
  const itemConditions = new Map<string, OptionCondition>();

  for (const rule of targetRules) {
    if (rule.operator === 'ITEM_EQUALS') {
      const valueId = rule.sourceItemId;
      if (!valueId) continue;
      const source = options.find((option) =>
        option.settings.values.some((value) => value.id === valueId),
      );
      if (!source) continue;
      const operator: ConditionOperator =
        rule.action === 'HIDE_OPTION' ? 'is_none_of' : 'is_any_of';
      const key = `${source.id}:${operator}`;
      const existing = itemConditions.get(key);
      if (existing) {
        existing.valueIds.push(valueId);
        continue;
      }
      const condition: OptionCondition = {
        ...createCondition(),
        optionId: source.id,
        operator,
        valueIds: [valueId],
      };
      itemConditions.set(key, condition);
      conditions.push(condition);
      continue;
    }

    const operator = RULE_OPERATORS[rule.operator];
    if (!operator || !rule.sourceSetId) continue;
    conditions.push({
      ...createCondition(),
      optionId: rule.sourceSetId,
      operator,
      value: rule.comparisonValue == null ? '' : String(rule.comparisonValue),
    });
  }

  return {
    conditions,
    conditionLogic: targetRules[0]?.logicOperator === 'OR' ? 'or' : 'and',
  };
}

const withConditions = (options: CampaignOption[], rules: OptionRuleLike[]): CampaignOption[] =>
  options.map((option) => {
    const { conditions, conditionLogic } = conditionsFromRules(option.id, rules, options);
    return conditions.length > 0 ? { ...option, conditions, conditionLogic } : option;
  });

const OPTION_ASSET_KEYS = [
  'artworkAssetId',
  'clipartId',
  'vectorId',
  'fontId',
  'patternId',
  'colorId',
  'characterId',
] as const;

type MediaLike = Pick<MediaResponseDto, 'fileUrl' | 'mimeType'>;

type AssetReferenceLike = Partial<Record<(typeof OPTION_ASSET_KEYS)[number], number | null>> & {
  media?: MediaLike | null;
  thumbnailMedia?: MediaLike | null;
  color?: Pick<CampaignOptionAssetColorDto, 'fillType' | 'solidHex'> | null;
};

const assetReferenceOf = (
  raw: AssetReferenceLike | null | undefined,
): OptionAssetReference | null => {
  if (!raw) return null;
  const reference: OptionAssetReference = {};
  for (const key of OPTION_ASSET_KEYS) if (raw[key] != null) reference[key] = raw[key];
  return Object.keys(reference).length > 0 ? reference : null;
};

const sourceBindingOf = (raw: unknown): OptionSourceBinding | null => {
  if (!raw || typeof raw !== 'object') return null;
  const binding = raw as Partial<OptionSourceBinding>;
  return typeof binding.kind === 'string' &&
    typeof binding.facet === 'string' &&
    typeof binding.artworkId === 'number'
    ? (binding as OptionSourceBinding)
    : null;
};

interface OptionItemLike {
  id?: number | null;
  clientRef?: string;
  name?: string | null;
  value?: string | null;
  position: number;
  isVisible: boolean;
  thumbnailMediaId?: number | null;
  thumbnailUrl?: string | null;
  media?: MediaLike | null;
  thumbnailMedia?: MediaLike | null;
  sharedLayerId?: string | null;
  sourceLayoutId?: number | null;
  sourceCollectionId?: number | null;
  assetReference?: AssetReferenceLike | null;
}

const imageUrlOf = (media: MediaLike | null | undefined): string | undefined =>
  media?.mimeType.startsWith('image/') ? media.fileUrl : undefined;

const itemMediaUrlOf = (item: OptionItemLike): string | undefined =>
  imageUrlOf(item.media) ?? imageUrlOf(item.assetReference?.media);

const itemThumbnailOf = (item: OptionItemLike, capability: string | null): string | undefined =>
  item.thumbnailUrl ??
  imageUrlOf(item.thumbnailMedia) ??
  imageUrlOf(item.assetReference?.thumbnailMedia) ??
  itemMediaUrlOf(item) ??
  (capability && item.value ? campaignOptionItemThumbnail(capability, item.value) : undefined);

const itemFontOf = (item: OptionItemLike): Pick<OptionValue, 'fontUrl' | 'fontFamily'> => {
  const reference = item.assetReference;
  if (reference?.fontId == null) return {};
  const fontUrl = (item.media ?? reference.media)?.fileUrl;
  return fontUrl ? { fontUrl, fontFamily: personalizationFontFamilyOf(reference.fontId) } : {};
};

const itemColorOf = (item: OptionItemLike): string | undefined => {
  const color = item.assetReference?.color;
  return color?.fillType === 'solid' && color.solidHex
    ? (normalizeHex(color.solidHex) ?? undefined)
    : undefined;
};

interface OptionSetLike {
  id?: number | null;
  clientRef?: string;
  pageId?: number | null;
  capability?: string | null;
  layoutId?: number | null;
  name: string;
  type: ApiOptionType | null;
  origin?: ApiOptionOrigin | null;
  settings?: Record<string, unknown> | null;
  sourceBinding?: unknown;
  sourceSharedLayerId?: string | null;
  optionItems: OptionItemLike[];
}

const toOptionValues = (
  items: OptionItemLike[],
  isCustom: boolean,
  capability: string | null,
): OptionValue[] =>
  [...items]
    .sort((a, b) => a.position - b.position)
    .map((item) => ({
      id: item.id != null ? optionItemClientId(item.id) : (item.clientRef ?? generateId()),
      label: item.name ?? item.value ?? '',
      thumbnail: itemThumbnailOf(item, capability),
      thumbnailMediaId: item.thumbnailMediaId ?? null,
      hidden: !item.isVisible,
      ...(isCustom
        ? {}
        : {
            mediaUrl: itemMediaUrlOf(item),
            ...itemFontOf(item),
            color: itemColorOf(item),
            value: item.value ?? null,
            sourceLayoutId: item.sourceLayoutId ?? null,
            sourceCollectionId: item.sourceCollectionId ?? null,
            assetReference: assetReferenceOf(item.assetReference),
          }),
    }));

function optionFromSet(set: OptionSetLike): CampaignOption {
  const type = optionTypeFromApi(set.type);
  const origin = set.origin ? (API_TO_OPTION_ORIGIN[set.origin] ?? 'custom') : 'custom';
  const isCustom = origin === 'custom';
  const raw = set.settings ?? undefined;
  const templateId = raw?.templateId;
  const sourceBinding = isCustom ? undefined : sourceBindingOf(set.sourceBinding);
  const sharedLayerId =
    set.sourceSharedLayerId ??
    set.optionItems.find((item) => item.sharedLayerId)?.sharedLayerId ??
    null;
  const sourceElementId = isCustom
    ? undefined
    : ((typeof raw?.sourceElementId === 'string' ? raw.sourceElementId : null) ??
      elementIdOfBinding(sourceBinding) ??
      sharedLayerId ??
      undefined);
  const values = toOptionValues(set.optionItems, isCustom, set.capability ?? null);
  return {
    id: set.id != null ? optionSetClientId(set.id) : (set.clientRef ?? generateId()),
    type,
    label: set.name,
    unmappedApiType: set.type && set.type in API_TO_OPTION_TYPE ? undefined : set.type,
    origin,
    pageId: set.pageId ?? sourceBinding?.pageId,
    capability: set.capability ?? sourceBinding?.capability,
    sourceElementId,
    ...(isCustom
      ? {}
      : {
          thumbnail: values.find(isDesignOptionValue)?.thumbnail,
          sourceLayoutId: set.layoutId ?? null,
          sourceSharedLayerId: sharedLayerId,
          sourceBinding,
        }),
    templateId: typeof templateId === 'string' ? templateId : null,
    settings: fromApiOptionSettings(type, raw, values),
  };
}

const byPosition = <T extends { position: number }>(items: T[]) =>
  [...items].sort((a, b) => a.position - b.position);

export function hydrateCampaignOptions(
  detail: Pick<CampaignDetailDto, 'optionSets' | 'optionRules'>,
): CampaignOption[] {
  const options = byPosition(detail.optionSets ?? []).map((set) => optionFromSet(set));
  return withConditions(options, (detail.optionRules ?? []).map(fromResponseRule));
}

export function scenarioFromDraft(draft: CampaignScenarioDraftResponseDto): OptionScenario {
  const options = byPosition(draft.optionSets).map((set) => optionFromSet(set));
  const rules = draft.optionRules.flatMap((rule, index) => {
    const parsed = fromSelectionRule(rule, index);
    return parsed ? [parsed] : [];
  });
  return {
    id: draft.key,
    label: draft.name,
    isDefault: draft.isDefault,
    sourceFingerprint: draft.sourceFingerprint,
    options: withConditions(options, rules),
  };
}

export const defaultDraftElementId = (
  draft: Pick<DefaultOptionSetResponseDto, 'sourceSharedLayerId' | 'sourceLayerId'>,
): string => elementIdOfLayer(draft.sourceSharedLayerId, draft.sourceLayerId) ?? LAYOUTS_ELEMENT_ID;

export const optionFromDefaultDraft = (draft: DefaultOptionSetResponseDto): CampaignOption =>
  optionFromSet(draft);

export function toTemplateOptionInput(option: CampaignOption): OptionTemplateOptionInputDto {
  const { sourceElementId, templateId, ...settings } = toApiOptionSettings({
    ...option,
    settings: { ...option.settings, externalSettings: undefined },
  });
  void sourceElementId;
  void templateId;
  return {
    name: option.label,
    type: OPTION_TYPE_TO_API[option.type],
    settings,
    optionItems: option.settings.values.map((value, index) => ({
      name: value.label,
      value: value.label,
      position: index,
      isVisible: !value.hidden,
      thumbnailMediaId: value.thumbnailMediaId ?? null,
    })),
  };
}

interface TemplateOptionSnapshot {
  settings?: RawSettings;
  optionItems?: Array<{
    name?: string | null;
    value?: string | null;
    isVisible?: boolean;
    thumbnailMediaId?: number | null;
    thumbnailUrl?: string | null;
  }>;
}

export function templateFromResponse(dto: OptionTemplateResponseDto): SavedOptionTemplate {
  const type = optionTypeFromApi(dto.type);
  const option = (dto.data?.option ?? dto.data) as TemplateOptionSnapshot | undefined;
  const values: OptionValue[] = (option?.optionItems ?? []).map((item) => ({
    id: generateId(),
    label: item.name ?? item.value ?? '',
    thumbnail: item.thumbnailUrl ?? undefined,
    thumbnailMediaId: item.thumbnailMediaId ?? null,
    hidden: item.isVisible === false,
  }));
  return {
    id: String(dto.id),
    name: dto.name,
    type,
    settings: fromApiOptionSettings(type, option?.settings, values),
  };
}
