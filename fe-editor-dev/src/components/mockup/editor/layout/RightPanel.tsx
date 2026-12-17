'use client';

import type React from 'react';
import { EditMode } from '@/enums/global.enum';
import { useMockupEditorStore } from '@/stores/mockup';
import { useBackgroundColorPanel } from '@/hooks/editor/useBackgroundColorPanel';
import { useBackgroundPanelControls } from '@/hooks/editor/useBackgroundPanelControls';
import { useSkewPanelControls } from '@/hooks/editor/useSkewPanelControls';
import { useWarpPanelControls } from '@/hooks/editor/warp';
import { usePerspectiveReset } from '@/hooks/editor/usePerspectiveReset';
import { TRANSFORM_MODES, TRANSFORM_TITLES } from '@/constants/transformMode.constants';
import { BackgroundColorChooserPanel } from '../panels/BackgroundColorChooserPanel';
import { BackgroundPropertiesPanel } from '../panels/BackgroundPropertiesPanel';
import { PerspectivePanel, PrintAreaPropertiesPanel, SkewPanel, WarpPanel } from '../panels';
import { MockupImagePropertiesPanel } from '../panels/MockupImagePropertiesPanel';
import { MultiSelectPropertiesPanel } from '../panels/MultiSelectPropertiesPanel';
import { MockupPanelTitle } from '../panels/MockupPanelTitle';
import TutorialPopover from './TutorialPopover';

const TRANSFORM_DESCRIPTIONS: Record<string, string> = {
  [EditMode.PERSPECTIVE]:
    'Perspective helps you adjust your design to match the angle of the mockup.',
  [EditMode.SKEW]: 'Skew helps you adjust your print area to fit the shape of the mockup.',
  [EditMode.WARP]: 'Warp helps you adjust your print area to fit the shape of the mockup.',
};

interface RightPanelProps {
  isOpen?: boolean;
  showTutorial?: boolean;
  onDismissTutorial?: () => void;
  onViewTutorial?: () => void;
}

export const RightPanel = ({
  isOpen = true,
  showTutorial = false,
  onDismissTutorial,
  onViewTutorial,
}: RightPanelProps) => {
  const selectedLayerType = useMockupEditorStore((s) => s.selectedLayerType);
  const selectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const panelMode = useMockupEditorStore((s) => s.rightPanelMode);
  const backgroundPanelControls = useBackgroundPanelControls();
  const {
    skewValues,
    skewSelectedPresetIndex,
    setSkewValues,
    commitSession: commitSkewSession,
    handleReset: handleSkewReset,
    setSelectedPresetIndex,
  } = useSkewPanelControls();
  const {
    warpValues,
    canReset,
    handleChange: handleWarpChange,
    handleReset: handleWarpReset,
    commitSession: commitWarpSession,
  } = useWarpPanelControls();
  const isTransformMode = TRANSFORM_MODES.includes(panelMode);
  const hasSelection = selectedLayerType !== null;
  const isBackgroundPanel =
    !isTransformMode &&
    (panelMode === EditMode.BACKGROUND ||
      (selectedPrintAreaIds.length <= 1 && selectedLayerType === 'background'));
  const backgroundColorPanel = useBackgroundColorPanel(isBackgroundPanel);

  const { handleReset: handlePerspectiveReset, commit: commitPerspectiveSession } =
    usePerspectiveReset();

  if (!isOpen || (!hasSelection && !isTransformMode)) {
    return null;
  }

  const renderBackgroundPanel = () => (
    <BackgroundPropertiesPanel
      color={backgroundPanelControls.color}
      width={backgroundPanelControls.width}
      height={backgroundPanelControls.height}
      isColorPanelOpen={backgroundColorPanel.isOpen}
      onOpenColorPanel={backgroundColorPanel.open}
    />
  );

  const withTitle = (title: string, panel: React.ReactNode) => (
    <>
      <MockupPanelTitle title={title} />
      <div className='flex flex-col gap-5 py-5'>{panel}</div>
    </>
  );

  const renderContent = () => {
    switch (panelMode) {
      case EditMode.SKEW:
        return (
          <>
            <MockupPanelTitle title='Skew' />
            <div className='px-3.75 py-5'>
              <SkewPanel
                isOpen={true}
                values={skewValues}
                selectedPresetIndex={skewSelectedPresetIndex}
                onChange={setSkewValues}
                onSelectPreset={(presetIndex) => setSelectedPresetIndex(presetIndex)}
                onClearPreset={() => setSelectedPresetIndex(null)}
                onReset={handleSkewReset}
                onCommitSession={commitSkewSession}
              />
            </div>
          </>
        );

      case EditMode.PERSPECTIVE:
        return (
          <div className='px-3.75'>
            {' '}
            {/* design-allow-arbitrary: 15px panel gutter matching Slider grid */}
            <PerspectivePanel
              isOpen={true}
              onReset={() => {
                handlePerspectiveReset();
                commitPerspectiveSession();
              }}
            />
          </div>
        );

      case EditMode.WARP:
        return (
          <div className='px-3.75'>
            {' '}
            {/* design-allow-arbitrary: 15px panel gutter matching Slider grid */}
            <WarpPanel
              isOpen={true}
              values={warpValues}
              canReset={canReset}
              onChange={handleWarpChange}
              onReset={handleWarpReset}
              onCommitSession={commitWarpSession}
            />
          </div>
        );

      case EditMode.BACKGROUND:
        return renderBackgroundPanel();
      default: {
        if (selectedPrintAreaIds.length > 1) {
          return withTitle('Print Areas', <MultiSelectPropertiesPanel />);
        }

        switch (selectedLayerType) {
          case 'mockup-image':
            return withTitle('Mockup Image', <MockupImagePropertiesPanel />);
          case 'background':
            return renderBackgroundPanel();
          default:
            return withTitle('Print Area', <PrintAreaPropertiesPanel />);
        }
      }
    }
  };

  return (
    <div className='absolute top-0 right-4 w-(--width-property-panel) h-(--height-panel-inset) shrink-0'>
      {' '}
      {showTutorial && isTransformMode && onDismissTutorial && (
        <div className='absolute top-3 right-full mr-2 z-50'>
          <TutorialPopover
            title={TRANSFORM_TITLES[panelMode] || ''}
            description={TRANSFORM_DESCRIPTIONS[panelMode] || ''}
            arrowDirection='right'
            onViewTutorial={onViewTutorial}
            onGotIt={onDismissTutorial}
          />
        </div>
      )}
      {backgroundColorPanel.isOpen && (
        <div className='absolute top-0 right-full z-65 mr-4 h-full w-full' data-panel>
          <BackgroundColorChooserPanel onClose={backgroundColorPanel.close} />
        </div>
      )}
      <div
        className={
          isBackgroundPanel || panelMode === EditMode.SKEW
            ? 'w-full h-full bg-(--background-common-inverse) border border-(--border-common-card-on-surface) rounded-2xl overflow-y-auto flex flex-col'
            : isTransformMode
              ? 'w-full h-full bg-(--background-common-surface) border border-(--border-neutral-light) rounded-2xl overflow-y-auto flex flex-col gap-5 py-6'
              : 'w-full h-full bg-(--background-common-surface) border border-(--border-neutral-light) rounded-2xl overflow-y-auto flex flex-col'
        }
      >
        {renderContent()}
      </div>
    </div>
  );
};
