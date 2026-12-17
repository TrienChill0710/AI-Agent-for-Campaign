'use client';

import type { PersonalizationFacet } from '@makeit-pod/core/artwork/layers/personalization';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { ImagePlus } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import BuyerPreviewCard, {
  BuyerPreviewScrollArea,
} from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import { BuyerPreviewOptionHint } from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewOption';
import BuyerPreviewUploadBox from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewUploadBox';
import { resolvePreviewLayers } from '@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers';
import { useBuyerPreviewPlacement } from '@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement';
import PersonalizeSection, {
  PersonalizeTabBody,
} from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import TextField from '@/components/system/TextField/TextField';
import toast from '@/components/system/Toast/Toast';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';
import { loadImageSize } from '@/lib/artwork/imageCache';
import {
  applyRuntimeBuyerValues,
  type RuntimeBuyerPhoto,
  runtimeBuyerOptions,
} from '@/lib/artwork/runtimePlugins/personalize';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useSelectedRuntimeLayer } from './useSelectedRuntimeLayer';

/**
 * The plugin's buyer options for `layer`: its hooks run in the sandbox, so only when the
 * pin, the props or the size (the frame they get) change, never on a move.
 */
function useBuyerOptions(
  kind: RuntimeLayerKind | undefined,
  layer: ArtworkRuntimePluginLayer | null,
): ReturnType<typeof runtimeBuyerOptions> | null {
  const layerRef = useRef(layer);
  layerRef.current = layer;
  const plugin = layer?.plugin;
  const props = layer?.props;
  const width = layer?.width;
  const height = layer?.height;
  // biome-ignore lint/correctness/useExhaustiveDependencies: these stand for the layer
  return useMemo(() => {
    const current = layerRef.current;
    return kind && current ? runtimeBuyerOptions(kind, current) : null;
  }, [kind, plugin, props, width, height]);
}

/**
 * Why the tab lists no option, or `null` when it does. Core gives no options while the
 * seller's switch is off, so an off switch is told by `enabled`, not by an empty list.
 */
function emptyMessage(
  { enabled, options, error }: ReturnType<typeof runtimeBuyerOptions>,
  pluginName: string,
): string | null {
  if (error) return "This layer's buyer options could not be read.";
  if (!enabled) {
    return `Buyers cannot change this layer. Turn it on in the ${pluginName} settings of the Design tab.`;
  }
  return options.length === 0 ? 'Buyers cannot change this layer.' : null;
}

/**
 * The Personalize tab: what the plugin lets buyers change. Whether buyers may is one of the
 * plugin's own settings (in the Design tab), so this tab only reports it.
 */
export function RuntimePluginPersonalizeTab(): React.ReactElement | null {
  const { layer, kind } = useSelectedRuntimeLayer();
  const buyerOptions = useBuyerOptions(kind, layer);
  if (!layer || !kind || !buyerOptions) return null;
  const message = emptyMessage(buyerOptions, kind.current.name);
  return (
    <PersonalizeTabBody>
      <PersonalizeSection className='gap-2' flushTop>
        {message ? (
          <p className='t12-regular text-(--content-neutral-medium)'>{message}</p>
        ) : (
          <>
            <span className='t12-medium text-(--content-neutral-strong)'>Buyers can change</span>
            <ul className='flex flex-col gap-1'>
              {buyerOptions.options.map((option) => (
                <li key={option.facet} className='t12-regular text-(--content-neutral-strong)'>
                  {option.label}
                </li>
              ))}
            </ul>
            <p className='t12-regular text-(--content-neutral-medium)'>
              Buyers see these options on the storefront.
            </p>
          </>
        )}
      </PersonalizeSection>
    </PersonalizeTabBody>
  );
}

const PHOTO_ACCEPT = 'image/png,image/jpeg,image/webp';

/** A photo the buyer picked: its local URL (revoked when replaced) and what the plugin gets. */
type PickedPhoto = RuntimeBuyerPhoto & { url: string };

/**
 * The photo measured (and cached, so the bake knows its size) under a session path: a
 * `blob:` URL is not a stored file, so the bake draws it by that path and loads it back.
 * Null when it does not load or has no size.
 */
async function pickPhoto(file: File): Promise<PickedPhoto | null> {
  const url = URL.createObjectURL(file);
  const size = await loadImageSize(url);
  if (size) return { url, src: sessionSourceAlias(url), ...size };
  URL.revokeObjectURL(url);
  return null;
}

type Facet = PersonalizationFacet;

/**
 * Simulates the storefront: the buyer's text and photos stay in this preview and never touch
 * the layer, the store or undo history. Applied through the plugin's `personalization.apply`,
 * like the print; the board is drawn with the result in place.
 */
function RuntimeBuyerPreview({
  layout,
  layer,
  kind,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkRuntimePluginLayer;
  kind: RuntimeLayerKind;
}): React.ReactElement {
  const options = useBuyerOptions(kind, layer)?.options ?? [];
  const [drafts, setDrafts] = useState<Partial<Record<Facet, string>>>({});
  const [texts, setTexts] = useState<Partial<Record<Facet, string>>>({});
  const [photos, setPhotos] = useState<Partial<Record<Facet, PickedPhoto>>>({});
  const result = useMemo(
    () => applyRuntimeBuyerValues(kind, layer, { texts, images: photos }),
    [kind, layer, texts, photos],
  );
  const previewLayers = useMemo(
    () => resolvePreviewLayers(layout, result.ok ? result.layer : layer),
    [layout, layer, result],
  );
  const applyTexts = () => setTexts(drafts);

  // Each facet's latest pick wins; a newer pick, a remove or closing the preview drops it.
  const requestsRef = useRef<Partial<Record<Facet, number>>>({});
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(
    () => () => {
      requestsRef.current = {};
      for (const photo of Object.values(photosRef.current)) {
        if (photo) URL.revokeObjectURL(photo.url);
      }
    },
    [],
  );

  const setPhoto = (facet: Facet, photo: PickedPhoto | null) =>
    setPhotos((current) => {
      const previous = current[facet];
      if (previous && previous !== photo) URL.revokeObjectURL(previous.url);
      const next = { ...current };
      if (photo) next[facet] = photo;
      else delete next[facet];
      return next;
    });

  const onFile = (facet: Facet, file: File) => {
    const request = (requestsRef.current[facet] ?? 0) + 1;
    requestsRef.current[facet] = request;
    void pickPhoto(file).then((photo) => {
      if (requestsRef.current[facet] !== request) {
        if (photo) URL.revokeObjectURL(photo.url);
        return;
      }
      if (!photo) {
        toast.danger('This image could not be read', 'Try another photo.');
        return;
      }
      setPhoto(facet, photo);
    });
  };

  const onRemove = (facet: Facet) => {
    requestsRef.current[facet] = (requestsRef.current[facet] ?? 0) + 1;
    setPhoto(facet, null);
  };

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />
      <BuyerPreviewScrollArea>
        {result.ok ? null : <BuyerPreviewOptionHint text='This value could not be applied.' />}
        {options.map((option) => {
          if (!option.previewable) {
            return (
              <BuyerPreviewOptionHint
                key={option.facet}
                text={`${option.label}: not previewed in the editor yet.`}
              />
            );
          }
          if (option.type === 'IMAGE_UPLOAD') {
            return (
              <BuyerPreviewUploadBox
                key={option.facet}
                label={option.label}
                src={photos[option.facet]?.url ?? null}
                accept={PHOTO_ACCEPT}
                icon={<ImagePlus size={16} className='text-(--content-neutral-medium)' />}
                emptyLabel='Upload photo'
                replaceLabel='Replace image'
                onFile={(file) => onFile(option.facet, file)}
                onRemove={() => onRemove(option.facet)}
              />
            );
          }
          return (
            <TextField
              key={option.facet}
              size='xs'
              label={option.label}
              placeholder='Enter your text here'
              value={drafts[option.facet] ?? ''}
              onChange={(text) => setDrafts((current) => ({ ...current, [option.facet]: text }))}
              onBlur={applyTexts}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyTexts();
              }}
            />
          );
        })}
      </BuyerPreviewScrollArea>
    </BuyerPreviewCard>
  );
}

/** The buyer preview of a runtime plugin layer, floating beside its board. */
export function RuntimePluginBuyerPreviewPanel(): React.ReactElement | null {
  const { layoutId, layer, kind } = useSelectedRuntimeLayer();
  const layout = useArtworkEditorStore(
    (s) => s.layoutItems.find((item) => item.id === layoutId) ?? null,
  );
  const { frameRef, onPointerDown } = useBuyerPreviewPlacement(layoutId ?? '');
  if (!layout || !layer || !kind) return null;

  return (
    <div
      ref={frameRef}
      data-buyer-preview
      className='group/preview absolute top-0 left-0 z-10 origin-top-left cursor-grab touch-none select-none data-dragging:cursor-grabbing'
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
    >
      <RuntimeBuyerPreview key={layer.id} layout={layout} layer={layer} kind={kind} />
    </div>
  );
}
