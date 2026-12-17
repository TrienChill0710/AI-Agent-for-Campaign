'use client';

import { type PointerEvent, useState } from 'react';
import CreateMockupModal from '@/components/modal/CreateMockupModal';
import CanvasBottomBar from '@/components/editor/CanvasBottomBar';
import { DEFAULT_CANVAS_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { useMockupSelect } from '@/hooks/mockup/useMockupSelect';
import { useMockupEditorStore, useMockupWorkspaceStore, usePrintAreas } from '@/stores/mockup';
import type {
  BackgroundTransform,
  MockupImageTransform,
} from '@makeit-pod/core/mockup/model/mockup';
import ShirtIcon from '@/assets/images/mockup/shirt.svg';
import { useMockupImageKeyboard } from '@/hooks/editor/useMockupImageKeyboard';
import { clearEditorSelection } from '@/lib/editor/clearEditorSelection';
import { MockupCanvasToolbar } from '../MockupCanvasToolbar';
import { KonvaCanvasLoader } from './KonvaCanvasLoader';

const DEFAULT_MOCKUP_IMAGE_TRANSFORM: MockupImageTransform = {
  x: -1,
  y: -1,
  width: 500,
  height: 500,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  lockAspectRatio: true,
  opacity: 100,
  blendingMode: 'normal',
  fillMode: 'fill',
};

const DEFAULT_BACKGROUND_TRANSFORM: BackgroundTransform = {
  color: '#FFFFFF',
  opacity: 100,
  width: DEFAULT_CANVAS_SIZE,
  height: DEFAULT_CANVAS_SIZE,
  mode: 'solid',
  gradientStart: { color: '#FFFFFF', opacity: 100 },
  gradientEnd: { color: '#999999', opacity: 100 },
};

interface CenterCanvasProps {
  hideBottomBar?: boolean;
  canvasSize?: number;
  displaySize?: number;
  hideMockupStrip?: boolean;
}

export const CenterCanvas = ({
  hideBottomBar = false,
  canvasSize = DEFAULT_CANVAS_SIZE,
  displaySize = canvasSize,
  hideMockupStrip = false,
}: CenterCanvasProps) => {
  const [showAddMockupModal, setShowAddMockupModal] = useState(false);
  const activeTool = useMockupEditorStore((s) => s.activeTool);
  const isHandToolActive = activeTool === 'hand';
  const [isPanning, setIsPanning] = useState(false);
  const selectedMockups = useMockupWorkspaceStore((s) => s.selectedMockups);
  const activeMockupId = useMockupWorkspaceStore((s) => s.activeMockupId);
  const deleteMockup = useMockupWorkspaceStore((s) => s.deleteMockup);
  const replacedMockupImage = useMockupEditorStore((s) => s.replacedMockupImage);
  const zoomLevel = useMockupEditorStore((s) => s.zoomLevel);
  const printAreas = usePrintAreas();
  const hasPrintArea = printAreas.length > 0;
  const scaledDisplaySize = displaySize * (zoomLevel / 100);
  const emptyStateScale = Math.min(1, zoomLevel / 100);

  const mockupImages = selectedMockups.map((m) => ({
    id: m.id,
    src: m.preview,
    name: m.name,
  }));

  const handleMockupSelect = useMockupSelect({
    swiperInstance: null,
    mockupImages,
    defaultMockupImageTransform: DEFAULT_MOCKUP_IMAGE_TRANSFORM,
    defaultBackgroundTransform: DEFAULT_BACKGROUND_TRANSFORM,
  });

  const activeMockup = selectedMockups.find((m) => m.id === activeMockupId);
  const originalImage = activeMockup?.preview || null;
  const _displayImage = replacedMockupImage || originalImage;

  useMockupImageKeyboard();

  const handleCenterCanvasPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (isHandToolActive) setIsPanning(true);
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest('[data-preserve-selection]')) return;
    clearEditorSelection();
  };

  return (
    <div
      className='flex-1 flex flex-col items-center justify-center relative min-w-0 min-h-0'
      style={{ cursor: isHandToolActive ? (isPanning ? 'grabbing' : 'grab') : 'default' }}
      onPointerDown={handleCenterCanvasPointerDown}
      onPointerUp={() => setIsPanning(false)}
      onPointerCancel={() => setIsPanning(false)}
      onPointerLeave={() => setIsPanning(false)}
    >
      <div
        className='w-full min-h-0 overflow-visible flex items-center justify-center'
        style={{ height: displaySize }}
        data-preserve-selection
      >
        <div className='relative shrink-0 mx-auto' style={{ width: scaledDisplaySize }}>
          <div className='relative w-full' style={{ aspectRatio: `${canvasSize} / ${canvasSize}` }}>
            <KonvaCanvasLoader
              backgroundImage={_displayImage}
              width={canvasSize}
              height={canvasSize}
            />

            {!hasPrintArea && (
              <div className='absolute inset-0 flex items-center justify-center z-10 bg-black/40 rounded-lg pointer-events-none overflow-hidden'>
                <div
                  className='flex flex-col items-center gap-6 pointer-events-auto'
                  style={{ transform: `scale(${emptyStateScale})` }}
                >
                  <div className='flex flex-col items-center gap-2'>
                    <ShirtIcon className='w-12 h-12 text-white' />
                    <p className='text-base font-semibold text-white'>
                      Add a print area to get started
                    </p>
                    <p className='text-xs font-normal text-white'>
                      Define where artwork can be placed on the product.
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={() => useMockupEditorStore.setState({ triggerAddPrintArea: true })}
                    className='px-3 py-2 rounded-lg bg-(--background-primary-default) hover:bg-(--background-primary-hover) text-white text-xs font-bold cursor-pointer transition-colors'
                  >
                    Add print area
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {!hideBottomBar && (
        <>
          <CanvasBottomBar
            items={selectedMockups.map((mockup) => ({
              id: mockup.id,
              name: mockup.name,
              preview: mockup.preview,
            }))}
            activeItemId={activeMockupId}
            maxWidth={displaySize}
            hidden={hideMockupStrip}
            onSelect={handleMockupSelect}
            onDelete={deleteMockup}
            onAdd={() => setShowAddMockupModal(true)}
          />

          {!hideMockupStrip && (
            <CreateMockupModal
              open={showAddMockupModal}
              onClose={() => setShowAddMockupModal(false)}
            />
          )}
        </>
      )}

      <div className='absolute bottom-0 left-1/2 z-60 -translate-x-1/2' data-preserve-selection>
        <MockupCanvasToolbar />
      </div>
    </div>
  );
};
