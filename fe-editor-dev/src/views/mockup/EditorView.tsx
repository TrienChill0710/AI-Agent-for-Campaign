'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EditorCanvasBody, EditorCanvasRoot } from '@/components/editor/EditorCanvasLayout';
import { CenterCanvas } from '@/components/mockup/editor/canvas/CenterCanvas';
import MockupCanvasDots from '@/components/mockup/editor/canvas/MockupCanvasDots';
import EditorHeader from '@/components/mockup/editor/layout/EditorHeader';
import { LeftPanel } from '@/components/mockup/editor/layout/LeftPanel';
import { RightPanel } from '@/components/mockup/editor/layout/RightPanel';
import TransformTopBar from '@/components/mockup/editor/TransformTopBar';
import { EditMode } from '@/enums/global.enum';
import {
  SKEW_ONBOARDING_STORAGE_KEY,
  PERSPECTIVE_ONBOARDING_STORAGE_KEY,
  WARP_ONBOARDING_STORAGE_KEY,
} from '@/constants/editor.constants';
import { TRANSFORM_MODES, TRANSFORM_TITLES } from '@/constants/transformMode.constants';
import { useEditorMockupQueryLoader } from '@/hooks/editor/useEditorMockupQueryLoader';
import { useMockupDraftAutoSave } from '@/hooks/editor/useMockupDraftAutoSave';
import { useTransformSessionPersistence } from '@/hooks/editor/useTransformSessionPersistence';
import { useDraftRecovery } from '@/hooks/editor/useDraftRecovery';
import { useMockupUnsavedChanges } from '@/hooks/editor/useMockupUnsavedChanges';
import { usePerspectiveReset } from '@/hooks/editor/usePerspectiveReset';
import { useMockupEditorStore, usePerspectiveSessionStore } from '@/stores/mockup';
import { useWarpMode, useWarpNavigationGuard, useWarpPanelControls } from '@/hooks/editor/warp';
import { nodeLocalPointToTargetLayerLocal } from '@/lib/editor/perspectiveKonvaSpace';
import { normalizeWarpData } from '@makeit-pod/core/mockup/warp/normalizeWarpData';
import '@/lib/e2e/e2eGlobals';

function useTransformOnboarding(storageKey: string) {
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem(storageKey);
  });

  const dismiss = useCallback(() => {
    localStorage.setItem(storageKey, '1');
    setIsVisible(false);
  }, [storageKey]);

  return { isVisible, dismiss };
}

function EditorLoadingScreen(): React.ReactElement {
  return (
    <div className='bg-(--background-common-canvas) flex h-screen items-center justify-center'>
      <div className='w-8 h-8 border-4 border-(--border-neutral-medium) border-t-transparent rounded-full animate-spin' />
    </div>
  );
}

function EditorContent({ mockupId }: { mockupId?: string }): React.ReactElement {
  const panelMode = useMockupEditorStore((s) => s.rightPanelMode);
  const perspectiveValues = useMockupEditorStore((s) => s.perspectiveValues);
  const perspectiveBaselineValues = usePerspectiveSessionStore((s) => s.baseline?.values);
  const isPerspectiveAtDefault =
    perspectiveValues.xRotate === (perspectiveBaselineValues?.xRotate ?? 0) &&
    perspectiveValues.yRotate === (perspectiveBaselineValues?.yRotate ?? 0) &&
    perspectiveValues.zRotate === (perspectiveBaselineValues?.zRotate ?? 0) &&
    perspectiveValues.fov === (perspectiveBaselineValues?.fov ?? 0);
  // const setPanelMode = (value: EditMode) => useMockupEditorStore.setState({ rightPanelMode: value });
  const { handleViewTutorial, handleDone } = useWarpMode();
  const {
    canReset: canResetWarp,
    handleReset: handleWarpReset,
    commitSession: commitWarpSession,
  } = useWarpPanelControls();

  // Keep unsaved-changes tracking mounted across editor and transform modes.
  // EditorHeader unmounts when entering skew/perspective/warp mode, so the hook
  // must live on the parent to keep the beforeunload guard active while editing
  // transform-session fields (skewValues, perspectiveValues, warp fields).
  const unsavedChanges = useMockupUnsavedChanges();
  useMockupDraftAutoSave(mockupId);
  useTransformSessionPersistence(mockupId);

  const isTransformMode = useMemo(() => TRANSFORM_MODES.includes(panelMode), [panelMode]);
  const showRightPanel = panelMode !== EditMode.WARP && panelMode !== EditMode.PERSPECTIVE;
  const skewOnboarding = useTransformOnboarding(SKEW_ONBOARDING_STORAGE_KEY);
  const perspectiveOnboarding = useTransformOnboarding(PERSPECTIVE_ONBOARDING_STORAGE_KEY);
  const warpOnboarding = useTransformOnboarding(WARP_ONBOARDING_STORAGE_KEY);

  const onboardingByMode: Partial<Record<EditMode, { isVisible: boolean; dismiss: () => void }>> = {
    [EditMode.SKEW]: skewOnboarding,
    [EditMode.PERSPECTIVE]: perspectiveOnboarding,
    [EditMode.WARP]: warpOnboarding,
  };

  useWarpNavigationGuard();

  const activeOnboarding = onboardingByMode[panelMode];
  const showTutorial = !!activeOnboarding?.isVisible;

  const handleDismissTutorial = () => {
    activeOnboarding?.dismiss();
  };

  const { handleReset: handlePerspectiveResetBase, commit: commitPerspectiveSession } =
    usePerspectiveReset();

  const handlePerspectiveReset = useCallback(() => {
    const foundBeforeReset = handlePerspectiveResetBase();
    commitPerspectiveSession(foundBeforeReset);
  }, [handlePerspectiveResetBase, commitPerspectiveSession]);

  const handleWarpResetTopBar = useCallback(() => {
    if (!canResetWarp) return;
    handleWarpReset();
    commitWarpSession();
  }, [canResetWarp, commitWarpSession, handleWarpReset]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;

    window.__MAKEIT_E2E__ = {
      getWarpState: () => {
        const editor = useMockupEditorStore.getState();
        const selectedPrintAreaId = editor.selectedPrintAreaId;
        if (!selectedPrintAreaId) return null;

        const printArea = Object.values(editor.allPrintAreas)
          .flat()
          .find((pa) => pa.id === selectedPrintAreaId);
        const stage = editor.stageRef?.current;
        const rect = stage?.findOne(`#${selectedPrintAreaId}`);
        const uiLayer = rect?.getLayer();

        if (!printArea || !stage || !rect || !uiLayer) {
          return null;
        }

        const normalizedWarp = normalizeWarpData(printArea.width, printArea.height, {
          sliders: editor.warpValues,
          meshHandles: editor.warpMeshHandles,
          sourceMeshHandles: editor.warpSourceMeshHandles,
          meshTriangles: editor.warpMeshTriangles,
          meshEdges: editor.warpMeshEdges,
          anchors: editor.warpAnchors,
        });
        const meshHandles = normalizedWarp.meshHandles;
        const anchors = normalizedWarp.anchors;
        const stageBox = stage.container().getBoundingClientRect();
        const toViewport = (point: { x: number; y: number }) => {
          const uiPoint = nodeLocalPointToTargetLayerLocal(rect, point, uiLayer);
          return {
            x: stageBox.left + uiPoint.x,
            y: stageBox.top + uiPoint.y,
          };
        };

        return {
          selectedPrintAreaId,
          meshHandleCount: meshHandles.length,
          anchorCount: anchors.length,
          meshHandles: meshHandles.map((point) => ({ x: point.x, y: point.y })),
          anchors: anchors.map((anchor) => ({ id: anchor.id, x: anchor.x, y: anchor.y })),
          viewportMeshHandles: meshHandles.map(toViewport),
          viewportAnchors: anchors.map((anchor) => ({ ...anchor, ...toViewport(anchor) })),
          viewportInnerPoint:
            meshHandles.length > 0
              ? toViewport({
                  x: meshHandles.reduce((sum, point) => sum + point.x, 0) / meshHandles.length,
                  y: meshHandles.reduce((sum, point) => sum + point.y, 0) / meshHandles.length,
                })
              : null,
        };
      },
    };

    return () => {
      delete window.__MAKEIT_E2E__;
    };
  }, []);

  return (
    <EditorCanvasRoot className='relative isolate bg-(--background-common-canvas) flex flex-col'>
      <MockupCanvasDots className='-z-10' />
      {isTransformMode ? (
        <TransformTopBar
          title={TRANSFORM_TITLES[panelMode] || ''}
          onDone={handleDone}
          onReset={
            panelMode === EditMode.PERSPECTIVE
              ? handlePerspectiveReset
              : panelMode === EditMode.WARP
                ? handleWarpResetTopBar
                : undefined
          }
          isResetDisabled={
            panelMode === EditMode.PERSPECTIVE
              ? isPerspectiveAtDefault
              : panelMode === EditMode.WARP
                ? !canResetWarp
                : false
          }
        />
      ) : (
        <EditorHeader unsavedChanges={unsavedChanges} mockupId={mockupId} />
      )}

      <EditorCanvasBody className='gap-4 px-4 pb-4 overflow-clip'>
        {!isTransformMode && <LeftPanel />}
        <CenterCanvas hideMockupStrip={isTransformMode} />

        {showRightPanel && (
          <RightPanel
            showTutorial={showTutorial}
            onDismissTutorial={handleDismissTutorial}
            onViewTutorial={handleViewTutorial}
          />
        )}
      </EditorCanvasBody>
    </EditorCanvasRoot>
  );
}

export default function EditorPage({ mockupId }: { mockupId?: string }): React.ReactElement {
  const { isHydratingFromQuery, pendingDraft, restoreDraft, discardDraft } =
    useEditorMockupQueryLoader(mockupId);
  useDraftRecovery({ pendingDraft, onRestore: restoreDraft, onDiscard: discardDraft });

  if (isHydratingFromQuery || pendingDraft) {
    return <EditorLoadingScreen />;
  }

  return <EditorContent mockupId={mockupId} />;
}
