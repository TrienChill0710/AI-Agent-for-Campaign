import { arrayMove } from '@dnd-kit/sortable';
import type { Dispatch, SetStateAction } from 'react';
import { toast } from '@/components/system/Toast/Toast';
import type {
  ConditionLogic,
  OptionCondition,
} from '@makeit-pod/core/personalization/conditions/types';
import type {
  CampaignOption,
  OptionSettings,
  OptionType,
  OptionValue,
  SavedOptionTemplate,
} from '@makeit-pod/core/personalization/options/types';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import { generateId } from '@makeit-pod/core/shared/id';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import { uploadFile } from '@/lib/services/upload.service';
import { apiErrorMessage } from '@/utils/apiError.util';

type SetOptions = Dispatch<SetStateAction<CampaignOption[]>>;

const INITIAL_IMAGE_UPLOAD_FAILED_MESSAGE = 'Upload failed. Please try again.';
const VALUE_THUMBNAIL_FAILED_MESSAGE = 'Failed to update thumbnail. Please try again.';

export const optionsReferencingValue = (
  options: CampaignOption[],
  optionId: string,
  valueId: string,
): CampaignOption[] =>
  options.filter((option) =>
    (option.conditions ?? []).some(
      (condition) => condition.optionId === optionId && condition.valueIds.includes(valueId),
    ),
  );

const withoutStaleValueIds = (
  option: CampaignOption,
  sourceOptionId: string,
  keep: ReadonlySet<string>,
): CampaignOption => {
  if (!option.conditions?.some((condition) => condition.optionId === sourceOptionId)) return option;
  return {
    ...option,
    conditions: option.conditions.map((condition) =>
      condition.optionId === sourceOptionId
        ? { ...condition, valueIds: condition.valueIds.filter((valueId) => keep.has(valueId)) }
        : condition,
    ),
  };
};

export function createOptionActions(setOptions: SetOptions) {
  const updateOption = (id: string, patch: Partial<CampaignOption>) =>
    setOptions((prev) =>
      prev.map((option) => (option.id === id ? { ...option, ...patch } : option)),
    );

  const updateSettings = (id: string, patch: Partial<OptionSettings>) =>
    setOptions((prev) =>
      prev.map((option) =>
        option.id === id ? { ...option, settings: { ...option.settings, ...patch } } : option,
      ),
    );

  const updateValues = (id: string, mapper: (values: OptionValue[]) => OptionValue[]) =>
    setOptions((prev) =>
      prev.map((option) =>
        option.id === id
          ? { ...option, settings: { ...option.settings, values: mapper(option.settings.values) } }
          : option,
      ),
    );

  const replaceValues = (
    id: string,
    patchOf: (option: CampaignOption) => Partial<CampaignOption> & { settings: OptionSettings },
  ) =>
    setOptions((prev) => {
      const target = prev.find((option) => option.id === id);
      if (!target) return prev;
      const patch = patchOf(target);
      const keep = new Set(patch.settings.values.map((value) => value.id));
      return prev.map((option) =>
        option.id === id ? { ...option, ...patch } : withoutStaleValueIds(option, id, keep),
      );
    });

  const changeType = (id: string, type: OptionType) =>
    replaceValues(id, () => ({
      type,
      unmappedApiType: undefined,
      settings: createOptionSettings(type),
      templateId: null,
    }));

  const applyTemplate = (id: string, template: SavedOptionTemplate) =>
    replaceValues(id, (option) => ({
      settings: {
        ...structuredClone(template.settings),
        externalSettings: option.settings.externalSettings,
      },
      templateId: template.id,
    }));

  const updateValue = (id: string, valueId: string, patch: Partial<OptionValue>) =>
    updateValues(id, (values) =>
      values.map((value) => (value.id === valueId ? { ...value, ...patch } : value)),
    );

  const reorderValues = (id: string, from: number, to: number) =>
    updateValues(id, (values) => arrayMove(values, from, to));

  const addValue = (id: string) =>
    updateValues(id, (values) => [{ id: generateId(), label: '', hidden: false }, ...values]);

  const removeValue = (id: string, valueId: string) =>
    setOptions((prev) => {
      const option = prev.find((item) => item.id === id);
      if (!option) return prev;
      const { settings } = option;
      const next = {
        ...settings,
        values: settings.values.filter((value) => value.id !== valueId),
        defaultValueId: settings.defaultValueId === valueId ? null : settings.defaultValueId,
      };
      const keep = new Set(next.values.map((value) => value.id));
      return prev.map((item) =>
        item.id === id ? { ...item, settings: next } : withoutStaleValueIds(item, id, keep),
      );
    });

  const changeValueThumbnail = async (id: string, valueId: string, value: ThumbnailValue) => {
    try {
      const { fileUrl, mediaId } = await uploadFile('image', value.file, { variant: 'thumbnail' });
      updateValue(id, valueId, { thumbnail: fileUrl, thumbnailMediaId: mediaId });
      return true;
    } catch (error) {
      console.error('Failed to upload value thumbnail:', error);
      toast.danger(apiErrorMessage(error, VALUE_THUMBNAIL_FAILED_MESSAGE));
      return false;
    }
  };

  const reorderOptions = (from: number, to: number) =>
    setOptions((prev) => arrayMove(prev, from, to));

  const removeOptions = (ids: ReadonlySet<string>) =>
    setOptions((prev) => prev.filter((option) => !ids.has(option.id)));

  const insertAfter = (copies: ReadonlyMap<string, CampaignOption>) =>
    setOptions((prev) =>
      prev.flatMap((option) => {
        const copy = copies.get(option.id);
        return copy ? [option, copy] : [option];
      }),
    );

  const markRequired = (ids: ReadonlySet<string>) =>
    setOptions((prev) =>
      prev.map((option) =>
        ids.has(option.id)
          ? { ...option, settings: { ...option.settings, required: true } }
          : option,
      ),
    );

  const updateConditions = (
    ids: ReadonlySet<string>,
    mapper: (conditions: OptionCondition[]) => OptionCondition[],
  ) =>
    setOptions((prev) =>
      prev.map((option) =>
        ids.has(option.id) ? { ...option, conditions: mapper(option.conditions ?? []) } : option,
      ),
    );

  const addCondition = (ids: ReadonlySet<string>, condition: OptionCondition) =>
    updateConditions(ids, (conditions) => [...conditions, { ...condition }]);

  const updateCondition = (
    ids: ReadonlySet<string>,
    conditionId: string,
    patch: Partial<OptionCondition>,
  ) =>
    updateConditions(ids, (conditions) =>
      conditions.map((condition) =>
        condition.id === conditionId ? { ...condition, ...patch } : condition,
      ),
    );

  const removeCondition = (ids: ReadonlySet<string>, conditionId: string) =>
    updateConditions(ids, (conditions) =>
      conditions.filter((condition) => condition.id !== conditionId),
    );

  const setConditionLogic = (ids: ReadonlySet<string>, conditionLogic: ConditionLogic) =>
    setOptions((prev) =>
      prev.map((option) => (ids.has(option.id) ? { ...option, conditionLogic } : option)),
    );

  const syncConditions = (ids: ReadonlySet<string>) =>
    setOptions((prev) => {
      const source = prev.find((option) => ids.has(option.id));
      if (!source) return prev;
      return prev.map((option) =>
        ids.has(option.id)
          ? {
              ...option,
              conditions: structuredClone(source.conditions ?? []),
              conditionLogic: source.conditionLogic,
            }
          : option,
      );
    });

  const uploadInitialImage = async (id: string, file: File) => {
    updateSettings(id, { isUploadingInitialImage: true });
    try {
      const { fileUrl, key } = await uploadFile('personalization_image', file);
      updateSettings(id, {
        initialImage: fileUrl,
        initialImageKey: key,
        isUploadingInitialImage: false,
      });
    } catch (error) {
      console.error('Failed to upload initial image:', error);
      updateSettings(id, { isUploadingInitialImage: false });
      toast.danger(
        error instanceof Error
          ? error.message
          : apiErrorMessage(error, INITIAL_IMAGE_UPLOAD_FAILED_MESSAGE),
      );
    }
  };

  return {
    updateOption,
    updateSettings,
    changeType,
    applyTemplate,
    updateValue,
    reorderValues,
    addValue,
    removeValue,
    changeValueThumbnail,
    reorderOptions,
    removeOptions,
    insertAfter,
    markRequired,
    addCondition,
    updateCondition,
    removeCondition,
    setConditionLogic,
    syncConditions,
    uploadInitialImage,
  };
}

export type OptionActions = ReturnType<typeof createOptionActions>;
