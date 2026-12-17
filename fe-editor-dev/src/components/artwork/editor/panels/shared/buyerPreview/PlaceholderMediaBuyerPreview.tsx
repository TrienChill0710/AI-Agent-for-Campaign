'use client';

import type React from 'react';
import { ImageUp, RefreshCw, Spline } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import { ACCEPTED_IMAGE_STRING } from '@/lib/artwork/imageUploadValidation';
import { ACCEPTED_VECTOR_STRING } from '@/lib/artwork/vectorUploadValidation';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import BuyerPreviewCard, { BuyerPreviewScrollArea } from './BuyerPreviewCard';
import BuyerPreviewEffectTabs from './BuyerPreviewEffectTabs';
import BuyerPreviewLayoutStage from './BuyerPreviewLayoutStage';
import { BuyerPreviewColorOption, BuyerPreviewOptionGrid } from './BuyerPreviewOption';
import BuyerPreviewUploadBox from './BuyerPreviewUploadBox';
import { usePlaceholderBuyerPreviewState } from './usePlaceholderBuyerPreviewState';

export default function PlaceholderMediaBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkImageLayer | ArtworkVectorLayer;
}): React.ReactElement {
  const {
    isVector,
    allowUpload,
    uploadedSrc,
    handleFile,
    handleRemove,
    showEffects,
    effectOptions,
    activeEffectId,
    setEffectId,
    color,
    previewLayers,
    photo,
  } = usePlaceholderBuyerPreviewState(layout, layer);

  return (
    <BuyerPreviewCard
      action={
        isVector ? null : (
          <IconButton
            size='24'
            icon={
              <RefreshCw
                size={16}
                className={`text-(--content-neutral-medium) ${photo.isProcessing ? 'animate-spin' : ''}`}
              />
            }
            aria-label='Refresh preview'
            tooltip='Refresh preview'
            tooltipPlacement='top'
            isDisabled={!photo.canRefresh || photo.isProcessing}
            onPress={() => void photo.refresh()}
            className='rounded-lg!'
          />
        )
      }
    >
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />

      <BuyerPreviewScrollArea>
        {showEffects ? (
          <BuyerPreviewEffectTabs
            options={effectOptions}
            selectedId={activeEffectId}
            onSelect={setEffectId}
          />
        ) : null}

        <BuyerPreviewUploadBox
          label={isVector ? 'Upload vector' : 'Upload image'}
          src={uploadedSrc}
          accept={isVector ? ACCEPTED_VECTOR_STRING : ACCEPTED_IMAGE_STRING}
          icon={
            isVector ? (
              <Spline size={16} className='text-(--content-neutral-medium)' />
            ) : (
              <ImageUp size={16} className='text-(--content-neutral-medium)' />
            )
          }
          emptyLabel={isVector ? 'Upload vector' : 'Upload photo'}
          replaceLabel={isVector ? 'Replace vector' : 'Replace image'}
          isDisabled={!allowUpload}
          onFile={(file) => void handleFile(file)}
          onRemove={handleRemove}
        />

        {color.enabled && color.colors.length > 0 ? (
          <BuyerPreviewOptionGrid label='Swatch'>
            {color.colors.map((hex) => (
              <BuyerPreviewColorOption
                key={hex}
                color={hex}
                isSelected={hex === color.pickedColor}
                onPress={() => color.setPickedColor(hex)}
              />
            ))}
          </BuyerPreviewOptionGrid>
        ) : null}
      </BuyerPreviewScrollArea>
    </BuyerPreviewCard>
  );
}
