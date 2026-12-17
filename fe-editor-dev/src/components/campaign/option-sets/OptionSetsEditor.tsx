'use client';

import { type ReactNode, useMemo } from 'react';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { useLayoutThumbnails } from '@/hooks/campaign/useLayoutThumbnails';
import type { ArtworkPreviewPage } from '@/hooks/campaign/useArtworkPreviewSources';
import { optionsOfPage } from '@/lib/campaign/campaignPageOrder';
import type { DesignElement } from '@/types/campaign.types';
import AddOptionPanel from './AddOptionPanel';
import ConditionSetupPanel from './ConditionSetupPanel';
import EditorRail from './EditorRail';
import OptionListPanel from './OptionListPanel';
import OptionDetailPanel from './detail/OptionDetailPanel';
import BuyerPreviewLayout from './preview/BuyerPreviewLayout';
import OptionPreviewLayout from './preview/OptionPreviewLayout';
import type { OptionPageView } from './types';
import type { OptionSetsState } from './useOptionSetsState';

const NO_BOARDS: ArtworkPreviewPage['boards'] = [];

interface OptionSetsEditorProps {
  state: OptionSetsState;
  artworkImage: string;
  highlightImage: string;
  elements: DesignElement[];
  previewPages: ArtworkPreviewPage[];
  pageViews: OptionPageView[];
  drawnBoardId: string | null;
  isInPage: ((option: CampaignOption) => boolean) | undefined;
  pageTabs: ReactNode;
  campaignTitle: string;
}

export default function OptionSetsEditor({
  state,
  artworkImage,
  highlightImage,
  elements,
  previewPages,
  pageViews,
  drawnBoardId,
  isInPage,
  pageTabs,
  campaignTitle,
}: OptionSetsEditorProps) {
  const { activePageId, isMultiPage, options, pages } = state;
  const pageIdOf = isMultiPage ? state.pageIdOf : undefined;

  const groups = useMemo(
    () =>
      isMultiPage
        ? pageViews.map((page) => ({ page, options: optionsOfPage(options, page.id, pages) }))
        : [{ page: pageViews[0] ?? { id: 0, name: '' }, options }],
    [isMultiPage, options, pageViews, pages],
  );

  const pageElements = useMemo(() => {
    const inPage = isMultiPage
      ? elements.filter((element) => element.pageId === activePageId)
      : elements;
    return inPage.map((element) => ({
      ...element,
      bounds: drawnBoardId ? element.boundsByBoard?.[drawnBoardId] : undefined,
    }));
  }, [activePageId, drawnBoardId, elements, isMultiPage]);

  const activeBoards = previewPages.find((page) => page.id === activePageId)?.boards ?? NO_BOARDS;
  const hoveredOption = options.find((option) => option.id === state.hoveredOptionId);
  const hoveredElement = pageElements.find(
    (element) => element.id === hoveredOption?.sourceElementId,
  );
  const layouts = useLayoutThumbnails(activeBoards, hoveredElement?.layoutIds ?? null);

  const renderPanel = () => {
    if (state.activeTab === 'add') {
      return (
        <AddOptionPanel
          elements={state.availableElements}
          pages={pageViews}
          isMultiPage={isMultiPage}
          collapsedPageIds={state.collapsedAddPageIds}
          onTogglePageCollapsed={state.toggleAddPageCollapsed}
          onAddElement={state.addFromElement}
          onAddCustom={state.addCustom}
        />
      );
    }
    if (state.isConditionSetupOpen) {
      return (
        <ConditionSetupPanel
          targets={state.conditionTargets}
          options={state.options}
          actions={state.optionActions}
          pageIdOf={pageIdOf}
          onClose={state.closeConditionSetup}
        />
      );
    }
    if (state.editingOption) {
      const editingId = state.editingOption.id;
      return (
        <OptionDetailPanel
          key={state.editingOption.id}
          option={state.editingOption}
          options={state.options}
          actions={state.optionActions}
          pageIdOf={pageIdOf}
          templates={state.editingTemplates}
          isTemplatesLoading={state.isTemplatesLoading}
          onSaveTemplate={(name) => state.saveTemplate(editingId, name)}
          onRenameTemplate={state.renameTemplate}
          onDeleteTemplate={state.deleteTemplate}
          onApplyTemplate={(templateId) => state.applyTemplate(editingId, templateId)}
          onBack={state.closeOption}
        />
      );
    }
    return (
      <OptionListPanel
        groups={groups}
        isMultiPage={isMultiPage}
        selectedIds={state.selectedOptionIds}
        collapsedPageIds={state.collapsedOptionPageIds}
        onTogglePageCollapsed={state.toggleOptionPageCollapsed}
        actions={{
          onToggleOption: state.toggleOption,
          onTogglePage: state.togglePageSelection,
          onReorder: state.reorderOptionById,
          onReorderPages: state.reorderPages,
          onCopyOption: state.duplicateOption,
          onRemoveOption: state.removeOption,
          onCopySelected: state.duplicateSelection,
          onRemoveSelected: state.removeSelection,
          onMarkRequired: state.markRequired,
          onAddCondition: state.openConditionSetup,
          onGoToAdd: () => state.setActiveTab('add'),
          onOpenOption: state.openOption,
          onHoverOption: state.hoverOption,
        }}
      />
    );
  };

  if (state.viewMode === 'preview') {
    return (
      <BuyerPreviewLayout
        artworkImage={artworkImage}
        title={campaignTitle}
        options={state.options}
        values={state.previewValues}
        onValueChange={state.setPreviewValue}
        onEdit={state.editFromPreview}
        isInPage={isInPage}
        pageTabs={pageTabs}
      />
    );
  }

  return (
    <div className='flex min-h-0 flex-1 items-stretch gap-4 px-4 pb-4'>
      <div className='flex h-full shrink-0 overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface)'>
        <EditorRail activeTab={state.activeTab} onTabChange={state.setActiveTab} />
        <div className='flex h-full w-101 min-w-0 flex-col'>{renderPanel()}</div>
      </div>
      <OptionPreviewLayout
        className='max-w-224'
        artworkImage={artworkImage}
        highlightImage={highlightImage}
        elements={pageElements}
        layouts={layouts}
        options={state.options}
        values={state.previewValues}
        onValueChange={state.setPreviewValue}
        isInPage={isInPage}
        pageTabs={pageTabs}
        setup={{
          selectedIds: state.selectedOptionIds,
          hoveredId: state.hoveredOptionId,
          onHoverChange: state.hoverOption,
          onEdit: state.openOption,
          onCopy: state.duplicateOption,
          onRemove: state.removeOption,
          onReorder: state.optionActions.reorderOptions,
        }}
      />
    </div>
  );
}
