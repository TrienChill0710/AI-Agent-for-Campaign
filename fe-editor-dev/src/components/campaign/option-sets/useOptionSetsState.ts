'use client';

import { useLayoutScopedPreviewValues } from '@/hooks/campaign/useLayoutScopedPreviewValues';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/components/system/Toast/Toast';
import { OPTION_TYPE_LABELS } from '@/constants/campaign.constants';
import { generateId } from '@makeit-pod/core/shared/id';
import {
  createOptionSettings,
  duplicateOption,
} from '@makeit-pod/core/personalization/options/options';
import { createCondition } from '@makeit-pod/core/personalization/conditions/conditions';
import type { CampaignOption, OptionType } from '@makeit-pod/core/personalization/options/types';
import { useOptionTemplates } from '@/hooks/campaign/useOptionTemplates';
import type { ScenarioApplyDto } from '@/lib/api/types.gen';
import {
  derivePageOrder,
  availableDesignElements,
  mergePageOrder,
  optionPageId,
  orderOptionsByPage,
  reorderPageOrder,
  resolvePageId,
} from '@/lib/campaign/campaignPageOrder';
import type { CampaignArtworkPage, DesignElement, OptionScenario } from '@/types/campaign.types';
import { apiErrorMessage, apiErrorStatus } from '@/utils/apiError.util';
import { toggleSetItem, updateSetMembership } from '@/utils/common.util';
import { createOptionActions } from './optionActions';

export type OptionSetsPhase = 'loading' | 'scenario' | 'editor';
export type OptionSetsViewMode = 'setup' | 'preview';
export type OptionSetsTab = 'options' | 'add';

const HTTP_CONFLICT = 409;
const TEMPLATE_NAME_TAKEN_MESSAGE = 'A template with this name already exists.';
const TEMPLATE_SAVE_FAILED_MESSAGE = 'Failed to save template. Please try again.';
const TEMPLATE_RENAME_FAILED_MESSAGE = 'Failed to rename template. Please try again.';
const TEMPLATE_DELETE_FAILED_MESSAGE = 'Failed to delete template. Please try again.';
const SCENARIOS_FAILED_MESSAGE = 'Failed to build scenarios from your campaign.';
const NO_OPTIONS: CampaignOption[] = [];
const PEEK_DELAY_MS = 120;

const templateErrorMessage = (error: unknown, fallback: string) =>
  apiErrorStatus(error) === HTTP_CONFLICT
    ? TEMPLATE_NAME_TAKEN_MESSAGE
    : apiErrorMessage(error, fallback);

interface UseOptionSetsStateParams {
  isOpen: boolean;
  initialOptions: CampaignOption[];
  initialScenarioApply?: ScenarioApplyDto;
  elements: DesignElement[];
  pages: CampaignArtworkPage[];
  isElementsLoading: boolean;
  scenarios: OptionScenario[];
  isScenariosLoading: boolean;
  scenariosError: unknown;
}

export function useOptionSetsState({
  isOpen,
  initialOptions,
  initialScenarioApply,
  elements,
  pages,
  isElementsLoading,
  scenarios,
  isScenariosLoading,
  scenariosError,
}: UseOptionSetsStateParams) {
  const [phase, setPhase] = useState<OptionSetsPhase>('loading');
  const [viewMode, setViewModeState] = useState<OptionSetsViewMode>('setup');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [scenarioApply, setScenarioApply] = useState<ScenarioApplyDto | undefined>(undefined);
  const [activeTab, setActiveTabState] = useState<OptionSetsTab>('options');
  const [rawOptions, setOptions] = useState<CampaignOption[]>([]);
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<string>>(new Set());
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  const [conditionTargetIds, setConditionTargetIds] = useState<ReadonlySet<string> | null>(null);
  const [pageOrderState, setPageOrderState] = useState<number[] | null>(null);
  const [activePageIdState, setActivePageIdState] = useState<number | null>(null);
  const {
    values: previewValues,
    setValue: setPreviewValue,
    reset: resetPreviewValues,
  } = useLayoutScopedPreviewValues(rawOptions, pages);
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
  const [peekOptionId, setPeekOptionId] = useState<string | null>(null);
  const [collapsedOptionPageIds, setCollapsedOptionPageIds] = useState<ReadonlySet<number>>(
    new Set(),
  );
  const [collapsedAddPageIds, setCollapsedAddPageIds] = useState<ReadonlySet<number>>(new Set());
  const peekTimerRef = useRef<number | null>(null);
  const initialOptionsRef = useRef(initialOptions);
  initialOptionsRef.current = initialOptions;
  const initialScenarioApplyRef = useRef(initialScenarioApply);
  initialScenarioApplyRef.current = initialScenarioApply;
  const optionActions = createOptionActions(setOptions);

  const clearHover = useCallback(() => {
    if (peekTimerRef.current != null) window.clearTimeout(peekTimerRef.current);
    peekTimerRef.current = null;
    setHoveredOptionId(null);
    setPeekOptionId(null);
  }, []);

  useEffect(
    () => () => {
      if (peekTimerRef.current != null) window.clearTimeout(peekTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!isOpen) return;
    const seed = initialOptionsRef.current;
    setViewModeState('setup');
    setSelectedScenarioId(null);
    setScenarioApply(initialScenarioApplyRef.current);
    setSelectedOptionIds(new Set());
    setEditingOptionId(null);
    setConditionTargetIds(null);
    resetPreviewValues();
    clearHover();
    setPageOrderState(null);
    setActivePageIdState(null);
    setCollapsedOptionPageIds(new Set());
    setCollapsedAddPageIds(new Set());
    setActiveTabState('options');
    if (seed.length > 0) {
      setOptions(seed);
      setPhase('editor');
      return;
    }
    setOptions([]);
    setPhase('loading');
  }, [isOpen, clearHover, resetPreviewValues]);

  useEffect(() => {
    if (!isOpen || isElementsLoading || isScenariosLoading) return;
    setPhase((current) => (current === 'loading' ? 'scenario' : current));
  }, [isOpen, isElementsLoading, isScenariosLoading]);

  useEffect(() => {
    if (!isOpen || !scenariosError) return;
    console.error('Failed to generate campaign scenarios:', scenariosError);
    toast.danger(apiErrorMessage(scenariosError, SCENARIOS_FAILED_MESSAGE));
  }, [isOpen, scenariosError]);

  const selectedScenario =
    scenarios.find((scenario) => scenario.id === selectedScenarioId) ??
    scenarios.find((scenario) => scenario.isDefault) ??
    scenarios[0] ??
    null;
  const scenarioOptions = selectedScenario?.options ?? NO_OPTIONS;

  const options = rawOptions;
  const isMultiPage = pages.length > 1;

  const pageOrder = useMemo(
    () =>
      pageOrderState ? mergePageOrder(pageOrderState, pages) : derivePageOrder(options, pages),
    [options, pageOrderState, pages],
  );

  useEffect(() => {
    if (phase === 'editor' && pages.length > 0 && pageOrderState === null) {
      setPageOrderState(derivePageOrder(options, pages));
    }
  }, [options, pageOrderState, pages, phase]);

  const orderedPages = useMemo(
    () =>
      pageOrder.flatMap((id) => {
        const page = pages.find((item) => item.id === id);
        return page ? [page] : [];
      }),
    [pageOrder, pages],
  );

  const pinnedPageId =
    orderedPages.find((page) => page.id === activePageIdState)?.id ?? orderedPages[0]?.id ?? null;
  const activePageId = pinnedPageId;

  const pageIdOf = (option: Pick<CampaignOption, 'pageId'>) => optionPageId(option, pages);

  const orderedOptions = useMemo(
    () => orderOptionsByPage(options, pageOrder, pages),
    [options, pageOrder, pages],
  );

  const reorderOptionById = (activeId: string, overId: string) => {
    const from = options.findIndex((option) => option.id === activeId);
    const to = options.findIndex((option) => option.id === overId);
    if (from >= 0 && to >= 0) optionActions.reorderOptions(from, to);
  };

  const reorderPages = (from: number, to: number) =>
    setPageOrderState(reorderPageOrder(pageOrder, from, to));

  const setViewMode = (mode: OptionSetsViewMode) => {
    clearHover();
    setViewModeState(mode);
  };

  const openOption = (id: string) => {
    setActiveTab('options');
    setEditingOptionId(id);
    const option = options.find((item) => item.id === id);
    if (option && isMultiPage) setActivePageIdState(pageIdOf(option));
  };

  const hasLayoutScope = (id: string) =>
    options.find((item) => item.id === id)?.sourceLayoutId != null;

  const hoverOption = (id: string | null) => {
    if (peekTimerRef.current != null) window.clearTimeout(peekTimerRef.current);
    peekTimerRef.current = null;
    setHoveredOptionId(id);
    const option = id && isMultiPage ? options.find((item) => item.id === id) : undefined;
    const isOtherPage = option != null && pageIdOf(option) !== pinnedPageId;
    if (!id || isOtherPage || !hasLayoutScope(id)) {
      setPeekOptionId(null);
      return;
    }
    peekTimerRef.current = window.setTimeout(() => setPeekOptionId(id), PEEK_DELAY_MS);
  };

  const editFromPreview = (id: string) => {
    setViewMode('setup');
    setSelectedOptionIds(new Set([id]));
    openOption(id);
  };

  const setActiveTab = (tab: OptionSetsTab) => {
    setEditingOptionId(null);
    clearHover();
    setConditionTargetIds(null);
    setActiveTabState(tab);
  };

  const enterEditor = (seed: CampaignOption[]) => {
    setOptions(orderOptionsByPage(seed, derivePageOrder(seed, pages), pages));
    setSelectedOptionIds(new Set());
    setPageOrderState(null);
    setActiveTab('options');
    setPhase('editor');
  };

  const applyScenario = () => {
    if (!selectedScenario) return;
    setScenarioApply({
      scenarioId: selectedScenario.id,
      sourceFingerprint: selectedScenario.sourceFingerprint,
    });
    enterEditor(structuredClone(selectedScenario.options));
  };

  const startFromScratch = () => {
    setScenarioApply(undefined);
    enterEditor([]);
  };

  const availableElements = useMemo(
    () => availableDesignElements(elements, options, pages),
    [elements, options, pages],
  );

  const editingOption = useMemo(
    () => options.find((option) => option.id === editingOptionId) ?? null,
    [options, editingOptionId],
  );

  const {
    templates: editingTemplates,
    isLoading: isTemplatesLoading,
    createTemplate,
    renameTemplate: renameTemplateRequest,
    deleteTemplate: deleteTemplateRequest,
  } = useOptionTemplates(editingOption?.type ?? null);

  const saveTemplate = async (optionId: string, name: string) => {
    const option = options.find((item) => item.id === optionId);
    if (!option) return false;
    try {
      const template = await createTemplate(option, name);
      optionActions.updateOption(optionId, { templateId: template.id });
      return true;
    } catch (error) {
      console.error('Failed to save option template:', error);
      toast.danger(templateErrorMessage(error, TEMPLATE_SAVE_FAILED_MESSAGE));
      return false;
    }
  };

  const renameTemplate = async (templateId: string, name: string) => {
    const template = editingTemplates.find((item) => item.id === templateId);
    if (!template) return false;
    try {
      await renameTemplateRequest(template, name);
      return true;
    } catch (error) {
      console.error('Failed to rename option template:', error);
      toast.danger(templateErrorMessage(error, TEMPLATE_RENAME_FAILED_MESSAGE));
      return false;
    }
  };

  const deleteTemplate = async (templateId: string) => {
    const template = editingTemplates.find((item) => item.id === templateId);
    if (!template) return false;
    try {
      await deleteTemplateRequest(template);
      setOptions((prev) =>
        prev.map((option) =>
          option.templateId === templateId ? { ...option, templateId: null } : option,
        ),
      );
      return true;
    } catch (error) {
      console.error('Failed to delete option template:', error);
      toast.danger(apiErrorMessage(error, TEMPLATE_DELETE_FAILED_MESSAGE));
      return false;
    }
  };

  const applyTemplate = (optionId: string, templateId: string) => {
    const template = editingTemplates.find((item) => item.id === templateId);
    if (template) optionActions.applyTemplate(optionId, template);
  };

  const appendOption = (option: CampaignOption) => setOptions((prev) => [...prev, option]);

  const addFromElement = (element: DesignElement) => {
    if (!element.draftOption) return;
    const option = structuredClone(element.draftOption);
    appendOption(
      isMultiPage ? { ...option, pageId: resolvePageId(element.pageId, pages) } : option,
    );
  };

  const addCustom = (type: OptionType) =>
    appendOption({
      id: generateId(),
      type,
      label: OPTION_TYPE_LABELS[type],
      origin: 'custom',
      settings: createOptionSettings(type),
      ...(isMultiPage ? { pageId: pinnedPageId } : {}),
    });

  const toggleOption = (id: string, isSelected: boolean) =>
    setSelectedOptionIds((prev) => updateSetMembership(prev, [id], isSelected));

  const togglePageSelection = (ids: readonly string[]) =>
    setSelectedOptionIds((prev) => updateSetMembership(prev, ids, !ids.some((id) => prev.has(id))));

  const duplicateOptions = (ids: ReadonlySet<string>) => {
    const labels = new Set(options.map((option) => option.label));
    const copies = new Map<string, CampaignOption>();
    for (const option of options) {
      if (!ids.has(option.id)) continue;
      const copy = { ...duplicateOption(option, labels), capability: undefined };
      labels.add(copy.label);
      copies.set(option.id, copy);
    }
    optionActions.insertAfter(copies);
    return [...copies.values()].map((copy) => copy.id);
  };

  const duplicateSelection = (ids: ReadonlySet<string>) => {
    const copyIds = duplicateOptions(ids);
    setSelectedOptionIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      for (const id of copyIds) next.add(id);
      return next;
    });
  };

  const removeOptions = (ids: ReadonlySet<string>) => {
    optionActions.removeOptions(ids);
    setSelectedOptionIds((prev) => updateSetMembership(prev, [...ids], false));
    clearHover();
    if (editingOptionId && ids.has(editingOptionId)) setEditingOptionId(null);
  };

  const conditionTargets = useMemo(
    () => options.filter((option) => conditionTargetIds?.has(option.id)),
    [options, conditionTargetIds],
  );

  const openConditionSetup = (ids: ReadonlySet<string>) => {
    const targets = options.filter((option) => ids.has(option.id));
    if (targets.length === 0) return;
    clearHover();
    optionActions.syncConditions(ids);
    if (!targets[0].conditions?.length) {
      optionActions.addCondition(ids, createCondition());
    }
    setConditionTargetIds(ids);
  };

  return {
    phase,
    viewMode,
    setViewMode,
    scenarios,
    selectedScenarioId: selectedScenario?.id ?? null,
    setSelectedScenarioId,
    scenarioOptions,
    scenarioApply,
    activeTab,
    setActiveTab,
    options,
    orderedOptions,
    pages,
    orderedPages,
    isMultiPage,
    activePageId,
    setActivePageId: (pageId: number) => {
      clearHover();
      setActivePageIdState(pageId);
    },
    collapsedOptionPageIds,
    toggleOptionPageCollapsed: (pageId: number) =>
      setCollapsedOptionPageIds((prev) => toggleSetItem(prev, pageId)),
    collapsedAddPageIds,
    toggleAddPageCollapsed: (pageId: number) =>
      setCollapsedAddPageIds((prev) => toggleSetItem(prev, pageId)),
    peekOptionId,
    pageIdOf,
    reorderPages,
    reorderOptionById,
    selectedOptionIds,
    toggleOption,
    togglePageSelection,
    duplicateOption: (id: string) => duplicateOptions(new Set([id])),
    duplicateSelection,
    removeOption: (id: string) => removeOptions(new Set([id])),
    removeSelection: removeOptions,
    markRequired: optionActions.markRequired,
    conditionTargets,
    isConditionSetupOpen: conditionTargets.length > 0,
    openConditionSetup,
    closeConditionSetup: () => setConditionTargetIds(null),
    applyScenario,
    startFromScratch,
    availableElements,
    addFromElement,
    addCustom,
    editingOption,
    editingTemplates,
    isTemplatesLoading,
    saveTemplate,
    renameTemplate,
    deleteTemplate,
    applyTemplate,
    openOption,
    editFromPreview,
    closeOption: () => setEditingOptionId(null),
    previewValues,
    setPreviewValue,
    hoveredOptionId,
    hoverOption,
    optionActions,
  };
}

export type OptionSetsState = ReturnType<typeof useOptionSetsState>;
