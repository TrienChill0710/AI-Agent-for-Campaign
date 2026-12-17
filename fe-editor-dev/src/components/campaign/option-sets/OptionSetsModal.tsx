'use client';

import { useMemo, useState } from 'react';
import { DialogContent, DialogRoot } from '@/components/system/Dialog/Dialog';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { useArtworkDesignElements } from '@/hooks/campaign/useArtworkDesignElements';
import { useArtworkPageThumbnails } from '@/hooks/artwork/useArtworkPageTextures';
import {
  pageBoardOf,
  type PreviewLayoutPeek,
  useArtworkLayerHighlight,
  useArtworkPageOptionPreviews,
} from '@/hooks/campaign/useArtworkOptionPreview';
import { useCampaignScenarioDrafts } from '@/hooks/campaign/useCampaignScenarioDrafts';
import type { ScenarioApplyDto } from '@/lib/api/types.gen';
import type { OptionSetsResult } from '@/types/campaign.types';
import styles from '../Campaign.module.css';
import CampaignModalHeader from '../shared/CampaignModalHeader';
import OptionSetsEditor from './OptionSetsEditor';
import OptionSetsHeader from './OptionSetsHeader';
import OptionSetsLoading from './OptionSetsLoading';
import PageTabBar from './PageTabBar';
import { LayoutTileThumbnailsProvider } from './preview/LayoutTileThumbnails';
import { OptionSourcesProvider } from './preview/OptionSources';
import ScenarioPicker from './ScenarioPicker';
import type { OptionPageView } from './types';
import { useOptionSetsState } from './useOptionSetsState';

const NO_PAGE_IDS: number[] = [];

interface OptionSetsModalProps {
  isOpen: boolean;
  onClose: (result: OptionSetsResult | null) => void;
  campaignId: number | null;
  artworkId: string | null | undefined;
  artworkThumbnail: string;
  initialOptions: CampaignOption[];
  initialScenarioApply?: ScenarioApplyDto;
  campaignTitle: string;
}

export default function OptionSetsModal({
  isOpen,
  onClose,
  campaignId,
  artworkId,
  artworkThumbnail,
  initialOptions,
  initialScenarioApply,
  campaignTitle,
}: OptionSetsModalProps) {
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);

  const { elements, pages, previewPages, artworkImage, isLoading } = useArtworkDesignElements(
    artworkId,
    hasOpened,
  );
  const {
    scenarios,
    isLoading: isScenariosLoading,
    error: scenariosError,
  } = useCampaignScenarioDrafts(campaignId, isOpen && initialOptions.length === 0);
  const state = useOptionSetsState({
    isOpen,
    initialOptions,
    initialScenarioApply,
    elements,
    pages,
    isElementsLoading: isLoading,
    scenarios,
    isScenariosLoading,
    scenariosError,
  });
  const { orderedPages, activePageId, isMultiPage } = state;
  const pageIds = useMemo(
    () => (isMultiPage ? orderedPages.map((page) => page.id) : NO_PAGE_IDS),
    [isMultiPage, orderedPages],
  );
  const { thumbnails } = useArtworkPageThumbnails(artworkId, pageIds);
  const pageViews = useMemo<OptionPageView[]>(
    () =>
      orderedPages.map((page) => ({
        id: page.id,
        name: page.name,
        thumbnail: thumbnails[page.id],
      })),
    [orderedPages, thumbnails],
  );
  const editorOptions = state.phase === 'editor' ? state.options : null;
  const activePreviewPage = previewPages.find((page) => page.id === activePageId);
  const peek = useMemo<PreviewLayoutPeek | null>(() => {
    const option = editorOptions?.find((item) => item.id === state.peekOptionId);
    const element = elements.find(
      (item) => item.id === option?.sourceElementId && item.pageId === activePageId,
    );
    if (!activePreviewPage || activePageId == null || !element?.layoutIds?.length) return null;
    const drawn = pageBoardOf(activePreviewPage, previewPages, editorOptions, state.previewValues);
    if (!drawn || element.layoutIds.includes(drawn.id)) return null;
    return { pageId: activePageId, layoutId: Number(element.layoutIds[0]) };
  }, [
    activePageId,
    activePreviewPage,
    editorOptions,
    elements,
    previewPages,
    state.peekOptionId,
    state.previewValues,
  ]);
  const drawnBoardId = useMemo(
    () =>
      activePreviewPage
        ? (pageBoardOf(activePreviewPage, previewPages, editorOptions, state.previewValues, peek)
            ?.id ?? null)
        : null,
    [activePreviewPage, editorOptions, peek, previewPages, state.previewValues],
  );
  const previewImages = useArtworkPageOptionPreviews(
    previewPages,
    editorOptions,
    state.previewValues,
    {
      pageIds: activePageId == null ? NO_PAGE_IDS : [activePageId],
      peek,
      keepBackground: state.phase === 'editor' && state.viewMode === 'preview',
    },
  );
  const highlightImage = useArtworkLayerHighlight(
    previewPages,
    editorOptions,
    state.previewValues,
    {
      pageId: activePageId,
      sourceElementId: editorOptions?.find((item) => item.id === state.hoveredOptionId)
        ?.sourceElementId,
      peek,
    },
  );
  const previewImage =
    (activePageId != null && (previewImages[activePageId] ?? thumbnails[activePageId])) || '';
  const isInPage = useMemo(
    () =>
      isMultiPage ? (option: CampaignOption) => state.pageIdOf(option) === activePageId : undefined,
    [activePageId, isMultiPage, state.pageIdOf],
  );
  const pageTabs = isMultiPage ? (
    <PageTabBar pages={pageViews} activeId={activePageId} onSelect={state.setActivePageId} />
  ) : undefined;

  const handleClose = () =>
    onClose(
      state.phase === 'editor'
        ? { options: state.orderedOptions, scenarioApply: state.scenarioApply }
        : null,
    );

  return (
    <DialogRoot
      isOpen={isOpen}
      onOpenChange={(open) => !open && handleClose()}
      isDismissable={false}
      modalClassName={styles.modal}
    >
      <DialogContent
        className={`${styles.dialog} bg-(--background-common-canvas)`}
        aria-label='Create option sets'
      >
        <OptionSourcesProvider pages={previewPages}>
          {state.phase !== 'scenario' ? (
            <OptionSetsHeader
              viewMode={state.viewMode}
              onViewModeChange={state.setViewMode}
              onClose={handleClose}
            />
          ) : (
            <CampaignModalHeader title='Create option sets' onClose={handleClose} />
          )}
          {(state.phase === 'loading' || (state.phase === 'editor' && isLoading)) && (
            <OptionSetsLoading
              artworkThumbnail={artworkImage ?? artworkThumbnail}
              onCancel={handleClose}
            />
          )}
          {state.phase === 'scenario' && (
            <LayoutTileThumbnailsProvider pages={previewPages} options={state.scenarioOptions}>
              <ScenarioPicker
                artworkImage={previewImage}
                scenarios={state.scenarios}
                options={state.scenarioOptions}
                selectedId={state.selectedScenarioId}
                onSelect={state.setSelectedScenarioId}
                onUseScenario={state.applyScenario}
                onStartFromScratch={state.startFromScratch}
                previewValues={state.previewValues}
                onPreviewValueChange={state.setPreviewValue}
              />
            </LayoutTileThumbnailsProvider>
          )}
          {state.phase === 'editor' && !isLoading && (
            <LayoutTileThumbnailsProvider pages={previewPages} options={state.options}>
              <OptionSetsEditor
                state={state}
                artworkImage={previewImage}
                highlightImage={highlightImage}
                elements={elements}
                previewPages={previewPages}
                pageViews={pageViews}
                drawnBoardId={drawnBoardId}
                isInPage={isInPage}
                pageTabs={pageTabs}
                campaignTitle={campaignTitle}
              />
            </LayoutTileThumbnailsProvider>
          )}
        </OptionSourcesProvider>
      </DialogContent>
    </DialogRoot>
  );
}
