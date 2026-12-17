'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import SearchField from '@/components/system/SearchField/SearchField';
import Button from '@/components/system/Button/Button';
import { routesConstant } from '@/constants/router.constant';
import { EditMode } from '@/enums/global.enum';
import { MockupCategory } from '@/enums/mockup.enum';
import type { SelectedMockup, TemplateImage } from '@/interfaces/mockup.interface';
import { productImagesControllerFindAllOptions } from '@/lib/api/@tanstack/react-query.gen';
import { ProductImages } from '@/lib/api/sdk.gen';
import { useMockupWorkspaceStore, useMockupEditorStore } from '@/stores/mockup';
import { useUploadedImagesStore } from '@/stores/zustand';
import HiddenFileInputs from '@/components/upload/HiddenFileInputs';
import { useUpload } from '@/hooks/upload/useUpload';
import { MOCKUP_MAX_FILE_SIZE, MOCKUP_MAX_IMAGES } from '@/constants/format.constant';
import {
  DEFAULT_BACKGROUND_TRANSFORM,
  DEFAULT_MOCKUP_IMAGE_TRANSFORM,
} from '@makeit-pod/core/mockup/serialization/mockupResponseMappers';
import { isMockupEditorPath, activateMockup, appendUniqueMockups } from '@/utils/mockup.util';
import CategorySidebar from '../mockup/create/CategorySidebar';
import ImageCard from '../mockup/ImageCard';
import MockupGrid from '../mockup/create/MockupGrid';
import ModalFooter from '../mockup/create/ModalFooter';
import UploadContent from '../mockup/create/UploadContent';

interface CreateMockupModalProps {
  open: boolean;
  onClose: () => void;
}

// Map API template → MockupCategory (stable ref, outside component)
const TEMPLATE_TO_CATEGORY: Record<string, MockupCategory> = {
  mens_clothing: MockupCategory.MENS_CLOTHING,
  womens_clothing: MockupCategory.WOMENS_CLOTHING,
  kids_clothing: MockupCategory.KIDS_CLOTHING,
  accessories: MockupCategory.ACCESSORIES,
  home_and_living: MockupCategory.HOME_LIVING,
};

const CreateMockupModal: React.FC<CreateMockupModalProps> = ({ open, onClose }) => {
  const [selectedCategory, setSelectedCategory] = useState<MockupCategory>(
    MockupCategory.YOUR_PRODUCT_PHOTO,
  );
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const uploadedImages = useUploadedImagesStore((s) => s.images);
  const isUploading = useUploadedImagesStore((s) => s.isUploading);
  const abortFn = useUploadedImagesStore((s) => s.abortFn);
  const setImages = useUploadedImagesStore((s) => s.setImages);

  const {
    imageInputRef,
    folderInputRef,
    handleFileChange,
    handleUploadImages,
    handleDrag,
    handleDrop,
    dragActive,
  } = useUpload({
    images: uploadedImages,
    onImagesChange: setImages,
    defaultSelected: false,
    maxFileSize: MOCKUP_MAX_FILE_SIZE,
    maxImages: MOCKUP_MAX_IMAGES,
  });

  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const setSelectedMockups = useMockupWorkspaceStore((s) => s.setSelectedMockups);
  const incrementMockupCounter = useMockupWorkspaceStore((s) => s.incrementMockupCounter);
  const uploadedImagesRef = useRef(uploadedImages);
  const isSyncingImagesRef = useRef(false);

  const handleClose = () => {
    if (isUploading && abortFn) {
      abortFn();
    }
    setSelectedTemplateIds([]);
    setSearchQuery('');
    setImages((prev) => prev.map((img) => ({ ...img, selected: false })));
    onClose();
  };

  // Auto-sync uploaded images to API when they have serverUrl
  const handleAutoSyncImages = useCallback(async () => {
    if (isSyncingImagesRef.current) return;
    isSyncingImagesRef.current = true;
    const attemptedImageIds = new Set<string>();
    let didSyncImages = false;

    try {
      while (true) {
        const imagesToSync = uploadedImagesRef.current.filter(
          (img): img is typeof img & { serverUrl: string; serverKey: string } =>
            Boolean(img.serverUrl && img.serverKey) &&
            !img.synced &&
            !attemptedImageIds.has(img.id),
        );

        if (imagesToSync.length === 0) break;

        const syncingIds = new Set(imagesToSync.map((img) => img.id));
        for (const id of syncingIds) attemptedImageIds.add(id);

        try {
          await ProductImages.productImagesControllerBulkCreate({
            body: {
              items: imagesToSync.map((img) => ({
                name: img.name,
                type: 't_shirt' as const,
                imageUrl: img.serverKey,
              })),
            },
          });
          didSyncImages = true;
          setImages((prev) =>
            prev.map((img) => (syncingIds.has(img.id) ? { ...img, synced: true } : img)),
          );
        } catch (error) {
          console.error('Failed to auto-sync images:', error);
        }
      }

      if (didSyncImages) {
        await queryClient.invalidateQueries(
          productImagesControllerFindAllOptions({ query: { limit: 100 } }),
        );
      }
    } finally {
      isSyncingImagesRef.current = false;
    }
  }, [queryClient, setImages]);

  // Effect to auto-sync when images are uploaded
  useEffect(() => {
    uploadedImagesRef.current = uploadedImages;
    void handleAutoSyncImages();
  }, [uploadedImages, handleAutoSyncImages]);

  // Fetch all product images for templates and uploaded images
  const { data: allProductImagesData, isLoading: isLoadingAllImages } = useQuery(
    productImagesControllerFindAllOptions({ query: { limit: 100 } }),
  );

  const { allProductImages, uploadedImagesFromApi } = useMemo(() => {
    const items =
      (allProductImagesData as any)?.data?.data ?? (allProductImagesData as any)?.data ?? [];
    if (!Array.isArray(items)) {
      return { allProductImages: [], uploadedImagesFromApi: [] };
    }

    const all: TemplateImage[] = [];
    const uploaded: TemplateImage[] = [];

    for (const dto of items) {
      const templateImage: TemplateImage = {
        id: String(dto.id),
        name: dto.name,
        preview: dto.imageUrl,
        category:
          (dto.template && TEMPLATE_TO_CATEGORY[dto.template]) || MockupCategory.YOUR_PRODUCT_PHOTO,
        productType: dto.type,
        productImageId: dto.id,
      };

      all.push(templateImage);

      if (!dto.template) {
        uploaded.push(templateImage);
      }
    }

    return { allProductImages: all, uploadedImagesFromApi: uploaded };
  }, [allProductImagesData]);

  const isSearching = searchQuery.trim().length > 0;

  const handleSelectedTemplatesChange = (templateIds: string[]) => {
    setSelectedTemplateIds(templateIds);
  };

  const handleToggleUploadedSelect = useCallback((imageId: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(imageId) ? prev.filter((id) => id !== imageId) : [...prev, imageId],
    );
  }, []);

  const handleRemoveItem = useCallback(
    (id: string) => {
      if (uploadedImages.some((img) => img.id === id)) {
        setImages(uploadedImages.map((img) => (img.id === id ? { ...img, selected: false } : img)));
      } else {
        setSelectedTemplateIds((prev) => prev.filter((tid) => tid !== id));
      }
    },
    [uploadedImages, setImages],
  );

  const selectedLocalImages = uploadedImages.filter((img) => img.selected);
  const selectedTemplates = useMemo(() => {
    return allProductImages.filter((img) => selectedTemplateIds.includes(img.id));
  }, [selectedTemplateIds, allProductImages]);

  const canSubmit = selectedLocalImages.length > 0 || selectedTemplateIds.length > 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddToEditor = async () => {
    setIsSubmitting(true);
    try {
      const mockupsFromTemplates: SelectedMockup[] = selectedTemplates.map((template) => {
        const counter = incrementMockupCounter();
        return {
          id: `mockup-${counter}`,
          name: 'Untitled',
          preview: template.preview,
          category: template.category,
          productImageId: template.productImageId,
        };
      });

      // For local uploaded images: they should already be synced to API
      // Just create mockups from the API images that were created from local uploads
      const mockupsFromLocalUploads: SelectedMockup[] = selectedLocalImages.map((img) => {
        const counter = incrementMockupCounter();
        return {
          id: `mockup-${counter}`,
          name: 'Untitled',
          preview: img.serverUrl || img.preview,
          category: MockupCategory.YOUR_PRODUCT_PHOTO,
          productImageId: undefined,
        };
      });

      const newMockups = [...mockupsFromTemplates, ...mockupsFromLocalUploads];

      const firstNewMockup = newMockups[0];

      if (isMockupEditorPath(pathname)) {
        appendUniqueMockups(newMockups);
        if (firstNewMockup) {
          activateMockup(firstNewMockup.id, firstNewMockup.preview);
        }
      } else {
        useMockupEditorStore.setState({
          rightPanelMode: EditMode.TUTORIAL,
          activeLeftPanelTab: null,
          zoomLevel: 100,
          selectedNodeId: null,
          selectedPrintAreaId: null,
          selectedPrintAreaIds: [],
          isPrintAreaSelected: false,
          selectedLayerType: null,
          perspectiveLiveCorners: null,
          allPrintAreas: {},
          allMockupImageTransforms: {},
          allBackgroundTransforms: {},
          allUndoSessions: {},
          mockupImageTransform: DEFAULT_MOCKUP_IMAGE_TRANSFORM,
          backgroundTransform: DEFAULT_BACKGROUND_TRANSFORM,
        });
        useMockupEditorStore.getState().reset({
          printAreas: [],
          mockupImageTransform: DEFAULT_MOCKUP_IMAGE_TRANSFORM,
          backgroundTransform: DEFAULT_BACKGROUND_TRANSFORM,
        });
        setSelectedMockups(newMockups);
        if (firstNewMockup) {
          activateMockup(firstNewMockup.id, firstNewMockup.preview);
        }
      }

      if (!isMockupEditorPath(pathname)) {
        router.push(`${routesConstant.mockup}/editor`);
      }

      onClose();
    } catch {
      toast.error('Failed to create product images. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const showUploadedGrid =
    !isSearching &&
    (uploadedImagesFromApi.length > 0 || uploadedImages.length > 0) &&
    selectedCategory === MockupCategory.YOUR_PRODUCT_PHOTO;

  const uploadingImages = uploadedImages.filter((img) => !img.serverUrl);
  const isDropTarget = !isSearching && selectedCategory === MockupCategory.YOUR_PRODUCT_PHOTO;
  const dropHandlers = isDropTarget
    ? {
        onDragEnter: handleDrag,
        onDragLeave: handleDrag,
        onDragOver: handleDrag,
        onDrop: handleDrop,
      }
    : {};

  return (
    <Dialog.Root
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) handleClose();
      }}
      width={1179}
    >
      <Dialog.Content>
        <div className='flex h-192.25 flex-col overflow-hidden'>
          <div className='flex items-center justify-between gap-6 border-b border-(--border-neutral-light) pl-6 pr-2 py-4'>
            <h2 className='text-2xl font-semibold text-(--content-neutral-strong) shrink-0'>
              Select mockup
            </h2>
            <div className='flex-1 flex items-center justify-end gap-4'>
              <SearchField
                placeholder='Search mockup...'
                className='flex-1 max-w-125'
                value={searchQuery}
                onChange={setSearchQuery}
              />
              <IconButton
                size='48'
                icon={<X size={24} />}
                onPress={handleClose}
                aria-label='Close'
              />
            </div>
          </div>

          <div className='flex flex-1 overflow-hidden'>
            <CategorySidebar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            <div
              {...dropHandlers}
              className={`relative flex flex-1 flex-col bg-(--background-common-surface) ${
                showUploadedGrid ? 'p-6' : 'items-center justify-center gap-2 p-6'
              }`}
            >
              {isDropTarget && showUploadedGrid && dragActive && (
                <div className='pointer-events-none absolute inset-3 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-(--border-primary-default) bg-(--background-common-surface)/80'>
                  <p className='text-base font-medium text-(--content-primary-default)'>
                    Drop images to upload
                  </p>
                </div>
              )}
              {isSearching ? (
                <MockupGrid
                  selectedTemplates={selectedTemplateIds}
                  onSelectedTemplatesChange={handleSelectedTemplatesChange}
                  searchQuery={searchQuery}
                />
              ) : selectedCategory === MockupCategory.YOUR_PRODUCT_PHOTO ? (
                showUploadedGrid ? (
                  <div className='w-full h-full flex flex-col gap-6'>
                    <div className='flex items-center justify-between shrink-0'>
                      <span className='text-sm text-(--content-neutral-medium)'>
                        {uploadedImagesFromApi.length} images uploaded
                        {isUploading && uploadingImages.length > 0 && (
                          <span className='ml-2 text-(--content-neutral-medium)'>
                            · {uploadingImages.length} uploading...
                          </span>
                        )}
                      </span>
                      <Button
                        variant='outline'
                        color='neutral'
                        size='small'
                        isDisabled={isUploading}
                        onPress={handleUploadImages}
                      >
                        Upload image
                      </Button>
                    </div>
                    <HiddenFileInputs
                      imageInputRef={imageInputRef}
                      folderInputRef={folderInputRef}
                      handleFileChange={handleFileChange}
                    />
                    <div className='flex-1 overflow-auto min-h-0'>
                      <div className='grid grid-cols-4 gap-3'>
                        {uploadedImagesFromApi.map((img) => (
                          <ImageCard
                            key={img.id}
                            preview={img.preview}
                            name={img.name}
                            selected={selectedTemplateIds.includes(img.id)}
                            onClick={() => handleToggleUploadedSelect(img.id)}
                          />
                        ))}
                        {uploadingImages.map((img) => (
                          <div
                            key={img.id}
                            className='aspect-square rounded-lg overflow-hidden bg-(--background-neutral-light) border border-(--border-neutral-light) animate-pulse'
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : isLoadingAllImages ? (
                  <div className='flex items-center justify-center h-full'>
                    <div className='w-8 h-8 border-4 border-(--border-neutral-medium) border-t-transparent rounded-full animate-spin' />
                  </div>
                ) : (
                  <UploadContent
                    dragActive={dragActive}
                    imageInputRef={imageInputRef}
                    folderInputRef={folderInputRef}
                    handleFileChange={handleFileChange}
                    handleDrag={handleDrag}
                    handleDrop={handleDrop}
                    handleUploadImages={handleUploadImages}
                  />
                )
              ) : (
                <MockupGrid
                  category={selectedCategory}
                  selectedTemplates={selectedTemplateIds}
                  onSelectedTemplatesChange={handleSelectedTemplatesChange}
                />
              )}
            </div>
          </div>

          <ModalFooter
            onSubmit={handleAddToEditor}
            disabled={!canSubmit || isSubmitting}
            selectedImages={selectedLocalImages}
            selectedTemplates={selectedTemplates}
            onRemoveItem={handleRemoveItem}
          />
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default CreateMockupModal;
