'use client';

import { ImagePlus, Layers, Frame, Loader2 } from 'lucide-react';
import { type ChangeEvent, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import Divider from '@/components/common/Divider';
import { ACCEPTED_IMAGE_INPUT } from '@/constants/format.constant';
import {
  DEFAULT_CANVAS_SIZE,
  DEFAULT_PRINT_AREA_HEIGHT,
  DEFAULT_PRINT_AREA_WIDTH,
  PRINT_AREA_OFFSET_X,
  PRINT_AREA_OFFSET_Y,
  PRINT_AREAS_PER_ROW,
} from '@makeit-pod/core/mockup/model/defaults';
import {
  useArtworkImageUpload,
  preloadImage,
  readLocalImageSize,
  validateArtworkFiles,
} from '@/hooks/editor/useArtworkImageUpload';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import type { LeftPanelTab } from '@/stores/mockup/types';
import { createDefaultPrintArea } from '@/types/editor.types';
import { generateId } from '@makeit-pod/core/shared/id';
import { AddMaskPanel, LayersPanel } from '../panels';

interface SidebarButtonProps {
  icon: React.ElementType;
  label: string;
  tooltip?: string;
  isActive?: boolean;
  loading?: boolean;
  onClick: () => void;
}

function SidebarButton({
  icon: Icon,
  label,
  tooltip,
  onClick,
  isActive,
  loading,
}: SidebarButtonProps) {
  return (
    <div className='relative group'>
      <button
        type='button'
        onClick={onClick}
        disabled={loading}
        className={
          /* design-allow-arbitrary: legacy layout/styling */ `flex flex-col items-center justify-center gap-1.5 w-15.5 h-13.5 rounded-lg p-2 cursor-pointer transition-colors text-(--content-neutral-medium) hover:bg-(--background-neutral-light) ${isActive && 'bg-(--background-primary-subtle) hover:bg-(--background-primary-subtle)'} ${loading && 'opacity-60 cursor-not-allowed'}`
        }
      >
        {loading ? (
          <Loader2
            className={`animate-spin ${isActive && 'text-(--content-primary-default)'}`}
            size={20}
          />
        ) : (
          <Icon className={`${isActive && 'text-(--content-primary-default)'}`} size={20} />
        )}
        <span className={`t10-medium leading-3 ${isActive && 'text-(--content-primary-default)'}`}>
          {label}
        </span>
      </button>
      {tooltip && (
        <div className='absolute left-full top-1/2 -translate-y-1/2 ml-2 px-3 py-1.5 bg-(--content-neutral-strong) text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity'>
          {tooltip}
        </div>
      )}
    </div>
  );
}

export const LeftPanel = () => {
  const activeTab = useMockupEditorStore((s) => s.activeLeftPanelTab);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const printAreas = usePrintAreas();
  const { isUploading, uploadArtworkFiles } = useArtworkImageUpload();

  const setActiveTab = useCallback(
    (u: LeftPanelTab | ((p: LeftPanelTab) => LeftPanelTab)) =>
      useMockupEditorStore.setState((s) => ({
        activeLeftPanelTab:
          typeof u === 'function'
            ? (u as (p: LeftPanelTab) => LeftPanelTab)(s.activeLeftPanelTab)
            : u,
      })),
    [],
  );

  const handleTabClick = (tab: LeftPanelTab) => {
    if (tab === 'print-area') {
      useMockupEditorStore.setState({ triggerAddPrintArea: true });
      return;
    }
    if (tab === 'image') {
      if (!isUploading) {
        imageInputRef.current?.click();
      }
      return;
    }
    setActiveTab(activeTab === tab ? null : tab);
  };

  const handleImageInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const validFiles = await validateArtworkFiles(files);
    if (validFiles.length === 0) return;

    const maxSize = DEFAULT_CANVAS_SIZE * 0.9;
    const createdPrintAreaIds: string[] = [];

    const createPendingPrintArea = async (file: File, index: number) => {
      const size = await readLocalImageSize(file);
      const configWidth = size?.width || DEFAULT_PRINT_AREA_WIDTH;
      const configHeight = size?.height || DEFAULT_PRINT_AREA_HEIGHT;
      const aspectRatio = configWidth / configHeight;

      let paWidth: number;
      let paHeight: number;

      if (aspectRatio >= 1) {
        paWidth = Math.min(configWidth, maxSize);
        paHeight = paWidth / aspectRatio;
        if (paHeight > maxSize) {
          paHeight = maxSize;
          paWidth = paHeight * aspectRatio;
        }
      } else {
        paHeight = Math.min(configHeight, maxSize);
        paWidth = paHeight * aspectRatio;
        if (paWidth > maxSize) {
          paWidth = maxSize;
          paHeight = paWidth / aspectRatio;
        }
      }

      paWidth = Math.round(paWidth);
      paHeight = Math.round(paHeight);

      const currentCount = printAreas.length + index;
      const offsetX = (currentCount % PRINT_AREAS_PER_ROW) * PRINT_AREA_OFFSET_X;
      const offsetY = Math.floor(currentCount / PRINT_AREAS_PER_ROW) * PRINT_AREA_OFFSET_Y;

      const id = `pa_${generateId()}`;
      const newPrintArea = createDefaultPrintArea(id, DEFAULT_CANVAS_SIZE, DEFAULT_CANVAS_SIZE, {
        name: `Print Area ${currentCount + 1}`,
        left: (DEFAULT_CANVAS_SIZE - paWidth) / 2 + offsetX,
        top: (DEFAULT_CANVAS_SIZE - paHeight) / 2 + offsetY,
        width: paWidth,
        height: paHeight,
      });

      useMockupEditorStore.getState().addPrintArea({
        ...newPrintArea,
        designImageUploading: true,
      });
      return id;
    };

    for (let index = 0; index < validFiles.length; index += 1) {
      createdPrintAreaIds.push(await createPendingPrintArea(validFiles[index], index));
    }

    const images = await uploadArtworkFiles(validFiles);
    if (images.length === 0) {
      useMockupEditorStore
        .getState()
        .setPrintAreas((prev) =>
          prev.map((pa) =>
            createdPrintAreaIds.includes(pa.id) ? { ...pa, designImageUploading: false } : pa,
          ),
        );
      return;
    }

    // Warm the browser cache so the design image swaps in without a placeholder flash.
    await Promise.all(images.map((image) => preloadImage(image.preview)));

    useMockupEditorStore.getState().setPrintAreas((prev) =>
      prev.map((pa) => {
        const idx = createdPrintAreaIds.indexOf(pa.id);
        const image = idx >= 0 ? images[idx] : undefined;
        if (!image) return pa;
        return { ...pa, designImage: image.preview, designImageUploading: false };
      }),
    );

    toast.success(images.length > 1 ? 'Print areas created.' : 'Print area created.');
  };

  return (
    <div className='absolute top-2 z-30 flex h-(--height-panel-inset) gap-2'>
      {/* Mini sidebar - hidden when mask panel is open */}
      {activeTab !== 'mask' && (
        <div className='w-17.5 h-max bg-(--background-common-surface) rounded-xl flex flex-col items-center py-2 px-1 gap-3 border border-(--border-neutral-light) shrink-0'>
          <div className='flex flex-col gap-4'>
            <SidebarButton
              icon={Frame}
              label='Print area'
              tooltip={activeTab === 'layer' ? undefined : 'Add print area'}
              onClick={() => handleTabClick('print-area')}
            />
            <SidebarButton
              icon={ImagePlus}
              label='Image'
              tooltip={activeTab === 'layer' ? undefined : 'Add images'}
              loading={isUploading}
              onClick={() => handleTabClick('image')}
            />
          </div>

          <Divider />

          <SidebarButton
            icon={Layers}
            label='Layers'
            tooltip={activeTab === 'layer' ? undefined : 'Show layers'}
            isActive={activeTab === 'layer'}
            onClick={() => handleTabClick('layer')}
          />
        </div>
      )}

      {activeTab === 'layer' && (
        <div className='h-full shrink-0'>
          <LayersPanel />
        </div>
      )}

      {activeTab === 'mask' && (
        <div className='h-full shrink-0'>
          <AddMaskPanel onClose={() => setActiveTab('layer')} />
        </div>
      )}

      <input
        ref={imageInputRef}
        type='file'
        accept={ACCEPTED_IMAGE_INPUT}
        multiple
        onChange={handleImageInputChange}
        disabled={isUploading}
        className='hidden'
      />
    </div>
  );
};
