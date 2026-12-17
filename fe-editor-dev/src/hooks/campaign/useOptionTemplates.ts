'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type {
  CampaignOption,
  OptionType,
  SavedOptionTemplate,
} from '@makeit-pod/core/personalization/options/types';
import {
  campaignControllerListOptionTemplatesOptions,
  campaignControllerListOptionTemplatesQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import {
  createOptionTemplate,
  deleteOptionTemplate,
  renameOptionTemplate,
} from '@/lib/campaign/campaignApi';
import {
  OPTION_TYPE_TO_API,
  templateFromResponse,
  toTemplateOptionInput,
} from '@/lib/campaign/campaignOptionSets';

const TEMPLATES_PAGE_SIZE = 100;
const TEMPLATES_STALE_MS = 60_000;
const EMPTY_TEMPLATES: SavedOptionTemplate[] = [];

export function useOptionTemplates(type: OptionType | null) {
  const queryClient = useQueryClient();
  const apiType = type ? OPTION_TYPE_TO_API[type] : null;

  const { data, isLoading } = useQuery({
    ...campaignControllerListOptionTemplatesOptions({
      query: { type: apiType ?? 'TEXT_INPUT', limit: TEMPLATES_PAGE_SIZE },
    }),
    enabled: apiType != null,
    staleTime: TEMPLATES_STALE_MS,
  });

  const templates = useMemo(
    () => data?.data.data.map(templateFromResponse) ?? EMPTY_TEMPLATES,
    [data],
  );

  const invalidate = useCallback(
    (templateType: OptionType) =>
      queryClient.invalidateQueries({
        queryKey: campaignControllerListOptionTemplatesQueryKey({
          query: { type: OPTION_TYPE_TO_API[templateType] },
        }),
      }),
    [queryClient],
  );

  const createTemplate = useCallback(
    async (option: CampaignOption, name: string) => {
      const created = await createOptionTemplate(name, toTemplateOptionInput(option));
      await invalidate(option.type);
      return templateFromResponse(created);
    },
    [invalidate],
  );

  const renameTemplate = useCallback(
    async (template: SavedOptionTemplate, name: string) => {
      await renameOptionTemplate(Number(template.id), name);
      await invalidate(template.type);
    },
    [invalidate],
  );

  const deleteTemplate = useCallback(
    async (template: SavedOptionTemplate) => {
      await deleteOptionTemplate(Number(template.id));
      await invalidate(template.type);
    },
    [invalidate],
  );

  return { templates, isLoading, createTemplate, renameTemplate, deleteTemplate };
}
