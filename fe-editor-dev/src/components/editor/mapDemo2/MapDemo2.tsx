'use client';

import type Konva from 'konva';
import type { SceneContext } from 'konva/lib/Context';
import { ImagePlus, X } from 'lucide-react';
import NextImage from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Key } from 'react-aria-components';
import { Group, Image as KonvaImage, Layer, Rect, Stage, Transformer } from 'react-konva';
import type { Map as LeafletMap } from 'leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Dialog from '@/components/system/Dialog/Dialog';
import Select, { SelectItem } from '@/components/system/Select/Select';
import Slider from '@/components/system/Slider/Slider';
import {
  type CustomMapStyle,
  searchOsmLocations,
  type MapLocation,
  type MapMaskShape,
  type MapStyle,
} from '@/lib/editor/mapDemo';
import { useMapDemoStore } from '@/stores/editor/mapDemoStore';
import Button from '@/components/system/Button/Button';

const STAGE_WIDTH = 1360;
const STAGE_HEIGHT = 860;
const MAP_FRAME_WIDTH = 650;
const MAP_FRAME_HEIGHT = 415;
const MAP_RENDER_PIXEL_RATIO = 3;
const MAP_INTERACTION_PIXEL_RATIO = 3;
const DEFAULT_MODAL_MAP_WIDTH = 620;
const MASK_OPTIONS: Array<{ value: MapMaskShape; label: string }> = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'circle', label: 'Circle' },
  { value: 'arch', label: 'Arch' },
];

type LeafletPreset = {
  id: MapStyle;
  label: string;
  tileUrl: string;
  subdomains?: string | string[];
  maxZoom?: number;
  attribution?: string;
  background: string;
  water: string;
  park: string;
  arterial: string;
  minor: string;
};

const LEAFLET_PRESETS: LeafletPreset[] = [
  {
    id: 'streets',
    label: 'OSM Streets',
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 19,
    background: '#ebe8e2',
    water: '#bfd8ea',
    park: '#cfe6c0',
    arterial: '#ffffff',
    minor: '#e8e1d8',
  },
  {
    id: 'light',
    label: 'Carto Light',
    tileUrl: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    subdomains: 'abcd',
    maxZoom: 20,
    background: '#f4f3f0',
    water: '#d3dce6',
    park: '#e2e7dc',
    arterial: '#ffffff',
    minor: '#e7e6e2',
  },
  {
    id: 'dark',
    label: 'Carto Dark',
    tileUrl: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    subdomains: 'abcd',
    maxZoom: 20,
    background: '#1f242a',
    water: '#2b3844',
    park: '#26302f',
    arterial: '#485260',
    minor: '#313943',
  },
  {
    id: 'outdoors',
    label: 'OpenTopo',
    tileUrl: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 17,
    background: '#e9e2d5',
    water: '#aec9dc',
    park: '#cadbae',
    arterial: '#fdf8ef',
    minor: '#e1d8c6',
  },
  {
    id: 'satellite',
    label: 'Esri Satellite',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
    background: '#2a3a2f',
    water: '#17324a',
    park: '#466b3d',
    arterial: '#b9b9b9',
    minor: '#6f6f6f',
  },
];

const fieldClassName =
  'w-full rounded-xl border border-(--border-neutral-light) bg-white px-3 py-2 text-sm text-(--content-neutral-strong) outline-none transition focus:border-(--border-primary-default)';
const labelClassName =
  'text-[11px] font-semibold uppercase tracking-[0.12em] text-(--content-neutral-medium)';

export function MapDemo2() {
  const containerRef = useRef<HTMLDivElement>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const mapRef = useRef<Konva.Group>(null);
  const modalMapRef = useRef<HTMLDivElement>(null);
  const customMaskInputRef = useRef<HTMLInputElement>(null);
  const customMaskUploadButtonRef = useRef<HTMLButtonElement>(null);

  const searchQuery = useMapDemoStore((state) => state.searchQuery);
  const location = useMapDemoStore((state) => state.location);
  const suggestions = useMapDemoStore((state) => state.suggestions);
  const zoom = useMapDemoStore((state) => state.zoom);
  const style = useMapDemoStore((state) => state.style);
  const customStyles = useMapDemoStore((state) => state.customStyles);
  const maskShape = useMapDemoStore((state) => state.maskShape);
  const customMaskDataUrl = useMapDemoStore((state) => state.customMaskDataUrl);
  const transform = useMapDemoStore((state) => state.transform);
  const setSearchQuery = useMapDemoStore((state) => state.setSearchQuery);
  const setSuggestions = useMapDemoStore((state) => state.setSuggestions);
  const applyLocation = useMapDemoStore((state) => state.applyLocation);
  const setZoom = useMapDemoStore((state) => state.setZoom);
  const setStyle = useMapDemoStore((state) => state.setStyle);
  const addCustomStyle = useMapDemoStore((state) => state.addCustomStyle);
  const setMaskShape = useMapDemoStore((state) => state.setMaskShape);
  const setCustomMaskDataUrl = useMapDemoStore((state) => state.setCustomMaskDataUrl);
  const setTransform = useMapDemoStore((state) => state.setTransform);
  const flipHorizontal = useMapDemoStore((state) => state.flipHorizontal);
  const flipVertical = useMapDemoStore((state) => state.flipVertical);

  const [canvasScale, setCanvasScale] = useState(1);
  const [mapImage, setMapImage] = useState<HTMLImageElement | null>(null);
  const [interactionMapImage, setInteractionMapImage] = useState<HTMLImageElement | null>(null);
  const [isMapRendering, setIsMapRendering] = useState(true);
  const [isMapInteracting, setIsMapInteracting] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState(searchQuery);
  const [draftLocation, setDraftLocation] = useState<MapLocation>(location);
  const [draftSuggestions, setDraftSuggestions] = useState<MapLocation[]>(suggestions);
  const [isDraftSearching, setIsDraftSearching] = useState(false);
  const [draftZoom, setDraftZoom] = useState(zoom);
  const [mapEngineError, setMapEngineError] = useState('');
  const [isCustomStyleModalOpen, setIsCustomStyleModalOpen] = useState(false);
  const [customStyleUrl, setCustomStyleUrl] = useState('');
  const [customStyleError, setCustomStyleError] = useState('');
  const [modalMapSize, setModalMapSize] = useState({
    width: DEFAULT_MODAL_MAP_WIDTH,
    height: getMapFrameHeight(DEFAULT_MODAL_MAP_WIDTH),
  });
  const suppressNextDraftSearchRef = useRef(false);
  const leafletMapRef = useRef<LeafletMap | null>(null);
  const isSyncingLeafletRef = useRef(false);
  const pendingLeafletViewportSyncRef = useRef<'instant' | 'animate'>('instant');
  const latestMapRenderRequestRef = useRef(0);
  const draftViewportRef = useRef({ location, zoom });
  const leafletStyleRef = useRef({ style, customStyles });
  const mapImageUrlsRef = useRef<string[]>([]);
  const customMaskImage = useImageFromDataUrl(customMaskDataUrl);
  const visibleMapImage = isMapInteracting && interactionMapImage ? interactionMapImage : mapImage;
  const activeCustomMaskImage = maskShape === 'custom' ? customMaskImage : null;

  useEffect(() => {
    const allPresets = buildAllLeafletPresets(customStyles);
    const hasStylePreset = allPresets.some((preset) => preset.id === style);
    if (!hasStylePreset) {
      setStyle(allPresets[0]?.id ?? LEAFLET_PRESETS[0].id);
    }
  }, [customStyles, setStyle, style]);

  const revokeMapImageUrls = useCallback(() => {
    for (const url of mapImageUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    mapImageUrlsRef.current = [];
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const height = entry.contentRect.height;
      const nextScale = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT, 1);
      setCanvasScale(nextScale > 0 ? nextScale : 1);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const transformer = transformerRef.current;
    const node = mapRef.current;
    if (!transformer || !node) return;

    transformer.nodes([node]);
    transformer.getLayer()?.batchDraw();
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(async () => {
      const nextSuggestions = await searchOsmLocations(searchQuery);
      setSuggestions(nextSuggestions);
    }, 250);

    return () => window.clearTimeout(handle);
  }, [searchQuery, setSuggestions]);

  useEffect(() => {
    if (!isLocationModalOpen) return;

    if (suppressNextDraftSearchRef.current) {
      suppressNextDraftSearchRef.current = false;
      setDraftSuggestions([]);
      setIsDraftSearching(false);
      return;
    }

    if (!draftQuery.trim()) {
      setDraftSuggestions([]);
      setIsDraftSearching(false);
      return;
    }

    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setIsDraftSearching(true);

      try {
        const nextSuggestions = await searchOsmLocations(draftQuery);
        if (!cancelled) {
          setDraftSuggestions(nextSuggestions);
        }
      } finally {
        if (!cancelled) {
          setIsDraftSearching(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
      setIsDraftSearching(false);
    };
  }, [draftQuery, isLocationModalOpen]);

  useEffect(() => {
    if (!isLocationModalOpen) return;

    const element = modalMapRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(1, Math.round(entry.contentRect.width));
      setModalMapSize({ width, height: getMapFrameHeight(width) });
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [isLocationModalOpen]);

  useEffect(() => {
    let cancelled = false;
    const requestId = latestMapRenderRequestRef.current + 1;
    latestMapRenderRequestRef.current = requestId;
    setIsMapRendering(true);

    const commitMapImages = (
      nextMap: { image: HTMLImageElement; url: string },
      nextInteractionMap: { image: HTMLImageElement; url: string },
    ) => {
      if (cancelled || latestMapRenderRequestRef.current !== requestId) {
        URL.revokeObjectURL(nextMap.url);
        URL.revokeObjectURL(nextInteractionMap.url);
        return false;
      }

      revokeMapImageUrls();
      mapImageUrlsRef.current = [nextMap.url, nextInteractionMap.url];
      setMapImage(nextMap.image);
      setInteractionMapImage(nextInteractionMap.image);
      setIsMapRendering(false);
      return true;
    };

    const renderMap = async () => {
      const nextMapCanvas = await renderLeafletStaticCanvas({
        width: MAP_FRAME_WIDTH,
        height: MAP_FRAME_HEIGHT,
        pixelRatio: MAP_RENDER_PIXEL_RATIO,
        zoom,
        style,
        customStyles,
        location,
      });
      const displayMapCanvas = activeCustomMaskImage
        ? applyCustomMaskToCanvas(nextMapCanvas, activeCustomMaskImage)
        : nextMapCanvas;
      const nextInteractionMapCanvas = createCanvasPreview(
        displayMapCanvas,
        MAP_FRAME_WIDTH,
        MAP_FRAME_HEIGHT,
        MAP_INTERACTION_PIXEL_RATIO,
      );
      const [nextMap, nextInteractionMap] = await Promise.all([
        createStaticImage(displayMapCanvas),
        createStaticImage(nextInteractionMapCanvas),
      ]);

      commitMapImages(nextMap, nextInteractionMap);
    };

    renderMap().catch(() => {
      if (!cancelled && latestMapRenderRequestRef.current === requestId) {
        setIsMapRendering(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeCustomMaskImage, customStyles, location, revokeMapImageUrls, style, zoom]);

  useEffect(() => {
    return () => {
      revokeMapImageUrls();
    };
  }, [revokeMapImageUrls]);

  useEffect(() => {
    draftViewportRef.current = { location: draftLocation, zoom: draftZoom };
  }, [draftLocation, draftZoom]);

  useEffect(() => {
    leafletStyleRef.current = { style, customStyles };
  }, [customStyles, style]);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const element = modalMapRef.current;
    if (!element) return;

    const syncFromLeaflet = () => {
      const map = leafletMapRef.current;
      if (!map || isSyncingLeafletRef.current) return;

      const center = map.getCenter();
      const nextZoom = map.getZoom();
      setDraftLocation((prev) => {
        if (
          Math.abs(prev.lat - center.lat) < 0.0000001 &&
          Math.abs(prev.lng - center.lng) < 0.0000001
        ) {
          return prev;
        }

        return {
          ...prev,
          id: `leaflet-${center.lat.toFixed(6)}-${center.lng.toFixed(6)}`,
          lat: center.lat,
          lng: center.lng,
        };
      });
      setDraftZoom((prev) => (Math.abs(prev - nextZoom) < 0.01 ? prev : nextZoom));
    };

    setMapEngineError('');

    try {
      const initialViewport = draftViewportRef.current;
      const initialStyle = leafletStyleRef.current;
      const map = L.map(element, {
        center: [initialViewport.location.lat, initialViewport.location.lng],
        zoom: initialViewport.zoom,
        zoomSnap: 1,
        zoomDelta: 1,
        zoomControl: true,
        attributionControl: false,
      });
      createLeafletTileLayer(initialStyle.style, initialStyle.customStyles).addTo(map);
      map.on('moveend', syncFromLeaflet);
      map.on('zoomend', syncFromLeaflet);
      leafletMapRef.current = map;
    } catch {
      setMapEngineError('Leaflet map could not load. Check network access and tile server.');
    }

    return () => {
      const map = leafletMapRef.current;
      leafletMapRef.current = null;
      map?.off('moveend', syncFromLeaflet);
      map?.off('zoomend', syncFromLeaflet);
      map?.remove();
    };
  }, [isLocationModalOpen]);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const map = leafletMapRef.current;
    if (!map) return;

    const { width, height } = modalMapSize;
    if (width < 1 || height < 1) return;
    map.invalidateSize();
  }, [isLocationModalOpen, modalMapSize]);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const map = leafletMapRef.current;
    if (!map) return;

    const center = map.getCenter();
    const currentZoom = map.getZoom();
    const hasCenterChange =
      Math.abs(center.lat - draftLocation.lat) > 0.0000001 ||
      Math.abs(center.lng - draftLocation.lng) > 0.0000001;
    const hasZoomChange = Math.abs(currentZoom - draftZoom) > 0.01;
    if (!hasCenterChange && !hasZoomChange) return;

    const syncMode = pendingLeafletViewportSyncRef.current;
    pendingLeafletViewportSyncRef.current = 'instant';
    isSyncingLeafletRef.current = true;
    map.stop();

    if (syncMode === 'animate') {
      const distanceKm = getDistanceInKilometers(
        center.lat,
        center.lng,
        draftLocation.lat,
        draftLocation.lng,
      );
      const clearSyncFlag = () => {
        isSyncingLeafletRef.current = false;
        map.off('moveend', clearSyncFlag);
      };

      map.on('moveend', clearSyncFlag);
      map.flyTo([draftLocation.lat, draftLocation.lng], draftZoom, {
        animate: true,
        duration: getLeafletFlyDuration(distanceKm, Math.abs(currentZoom - draftZoom)),
        easeLinearity: 0.2,
      });
      return;
    }

    map.setView([draftLocation.lat, draftLocation.lng], draftZoom, {
      animate: false,
    });
    isSyncingLeafletRef.current = false;
  }, [draftLocation.lat, draftLocation.lng, draftZoom, isLocationModalOpen]);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const map = leafletMapRef.current;
    if (!map) return;

    const nextLayer = createLeafletTileLayer(style, customStyles);
    map.eachLayer((layer: any) => {
      map.removeLayer(layer);
    });
    nextLayer.addTo(map);
    setMapEngineError('');
  }, [customStyles, isLocationModalOpen, style]);

  const updateTransformFromNode = useCallback(
    (node: Konva.Group) => {
      const signX = node.scaleX() < 0 ? -1 : 1;
      const signY = node.scaleY() < 0 ? -1 : 1;

      setTransform({
        x: node.x(),
        y: node.y(),
        rotation: node.rotation(),
        scaleX: Math.max(0.25, Math.abs(node.scaleX())) * signX,
        scaleY: Math.max(0.25, Math.abs(node.scaleY())) * signY,
      });
    },
    [setTransform],
  );

  const handleInteractionStart = useCallback(() => {
    setIsMapInteracting(true);
  }, []);

  const handleInteractionEnd = useCallback(
    (event: Konva.KonvaEventObject<Event>) => {
      updateTransformFromNode(event.target as Konva.Group);
      setIsMapInteracting(false);
    },
    [updateTransformFromNode],
  );

  const clipFunc = useCallback(
    (ctx: SceneContext) => {
      const width = MAP_FRAME_WIDTH;
      const height = MAP_FRAME_HEIGHT;

      ctx.beginPath();

      if (maskShape === 'rectangle' || maskShape === 'custom') {
        ctx.rect(0, 0, width, height);
      } else if (maskShape === 'rounded') {
        roundedRectPath(ctx, 0, 0, width, height, 34);
      } else if (maskShape === 'circle') {
        const radius = Math.min(width, height) / 2;
        ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2);
      } else if (maskShape === 'arch') {
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.28);
        ctx.quadraticCurveTo(width / 2, -height * 0.22, width, height * 0.28);
        ctx.lineTo(width, height);
        ctx.closePath();
      }

      ctx.clip();
    },
    [maskShape],
  );

  const openLocationModal = useCallback(() => {
    pendingLeafletViewportSyncRef.current = 'instant';
    setDraftQuery('');
    setDraftLocation(location);
    setDraftSuggestions([]);
    setIsDraftSearching(false);
    setDraftZoom(zoom);
    setIsLocationModalOpen(true);
  }, [location, zoom]);

  const closeLocationModal = useCallback(() => {
    pendingLeafletViewportSyncRef.current = 'instant';
    setIsLocationModalOpen(false);
    setMapEngineError('');
  }, []);

  const selectDraftLocation = useCallback((nextLocation: MapLocation) => {
    suppressNextDraftSearchRef.current = true;
    pendingLeafletViewportSyncRef.current = 'animate';
    setDraftLocation(nextLocation);
    setDraftQuery(nextLocation.name);
    setDraftSuggestions([]);
  }, []);

  const handleApplyLocation = useCallback(() => {
    setSearchQuery(draftLocation.name);
    setSuggestions(draftSuggestions);
    applyLocation(draftLocation);
    setZoom(draftZoom);
    closeLocationModal();
  }, [
    applyLocation,
    closeLocationModal,
    draftLocation,
    draftSuggestions,
    draftZoom,
    setSearchQuery,
    setSuggestions,
    setZoom,
  ]);

  const openCustomStyleModal = useCallback(() => {
    setCustomStyleUrl('');
    setCustomStyleError('');
    setIsCustomStyleModalOpen(true);
  }, []);

  const closeCustomStyleModal = useCallback(() => {
    setIsCustomStyleModalOpen(false);
    setCustomStyleError('');
  }, []);

  const handleSaveCustomStyle = useCallback(() => {
    const nextStyle = createCustomLeafletStyleFromUrl(customStyleUrl);
    if (!nextStyle) {
      setCustomStyleError(
        'Enter a tile URL with {z}/{x}/{y}, for example https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      );
      return;
    }

    addCustomStyle(nextStyle);
    closeCustomStyleModal();
  }, [addCustomStyle, closeCustomStyleModal, customStyleUrl]);

  const handleCustomStyleUrlChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setCustomStyleUrl(event.target.value);
      if (customStyleError) setCustomStyleError('');
    },
    [customStyleError],
  );

  const handleOpenCustomMaskPicker = useCallback(() => {
    customMaskInputRef.current?.click();
    customMaskUploadButtonRef.current?.blur();
  }, []);

  const handleCustomMaskUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.addEventListener('load', () => {
        if (typeof reader.result !== 'string') return;
        setCustomMaskDataUrl(reader.result);
      });
      reader.readAsDataURL(file);
      event.target.value = '';
    },
    [setCustomMaskDataUrl],
  );

  const handleClearCustomMask = useCallback(() => {
    setCustomMaskDataUrl(null);
    if (maskShape === 'custom') {
      setMaskShape('rectangle');
    }
  }, [maskShape, setCustomMaskDataUrl, setMaskShape]);

  return (
    <div className='fixed inset-0 flex overflow-hidden bg-(--background-common-canvas) text-(--content-neutral-strong)'>
      <aside className='min-h-0 w-[430px] shrink-0 overflow-y-auto overscroll-contain border-r border-(--border-neutral-light) bg-(--background-common-surface)'>
        <div className='flex items-center justify-between border-b border-(--border-neutral-light) px-6 py-5'>
          <div>
            <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-(--content-primary-default)'>
              Map Demo
            </p>
          </div>
        </div>

        <div className='space-y-5 px-6 py-5'>
          <Section title='Location Search'>
            <Field label=''>
              <div className='rounded-[18px] border border-(--border-neutral-light) bg-(--background-neutral-light)/35 px-4 py-3 text-sm leading-6 text-(--content-neutral-strong)'>
                <div>{location.name}</div>
                <div className='text-xs text-(--content-neutral-medium)'>
                  <p>Initial Location (lat, lng)</p>
                  <p>
                    {formatCoordinate(location.lat)}, {formatCoordinate(location.lng)}
                  </p>
                </div>
              </div>
            </Field>
            <Button variant='outline' color='neutral' size='medium' onClick={openLocationModal}>
              Select Initial Location
            </Button>
          </Section>

          <Section title='Map Behavior'>
            <MapStyleGallery
              customStyles={customStyles}
              selectedStyle={style}
              onSelect={setStyle}
              onAddCustomStyle={openCustomStyleModal}
            />
            <DemoSelect
              label='Mask shape'
              value={maskShape}
              onChange={(value) => setMaskShape(value as MapMaskShape)}
              options={MASK_OPTIONS}
              isDisabled={!!customMaskDataUrl}
            />
            <FieldGroup label='Custom mask'>
              <input
                ref={customMaskInputRef}
                type='file'
                accept='image/jpeg,image/png,image/webp'
                onChange={handleCustomMaskUpload}
                className='sr-only'
              />
              <div className='flex items-center gap-3 rounded-xl border border-(--border-neutral-light) px-3 py-2'>
                {customMaskDataUrl ? (
                  <NextImage
                    src={customMaskDataUrl}
                    alt=''
                    width={40}
                    height={40}
                    unoptimized
                    className='h-10 w-10 rounded-lg border border-(--border-neutral-light) object-cover'
                  />
                ) : (
                  <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-(--background-neutral-light) text-(--content-neutral-medium)'>
                    <ImagePlus size={18} aria-hidden='true' />
                  </div>
                )}
                <div className='min-w-0 flex-1'>
                  <div className='truncate text-sm font-medium text-(--content-neutral-strong)'>
                    {customMaskDataUrl ? 'Uploaded mask' : 'No mask selected'}
                  </div>
                </div>
                <Button
                  ref={customMaskUploadButtonRef}
                  onClick={handleOpenCustomMaskPicker}
                  size='small'
                  variant='outline'
                >
                  Upload
                </Button>
                {customMaskDataUrl && (
                  <Button
                    variant='outline'
                    onClick={handleClearCustomMask}
                    size='small'
                    className='h-9 w-9 rounded-full!'
                  >
                    <X size={16} aria-hidden='true' />
                  </Button>
                )}
              </div>
            </FieldGroup>
          </Section>

          <Section title='Transform'>
            <SliderField
              label='Rotation'
              min={-180}
              max={180}
              value={Math.round(transform.rotation)}
              onChange={(value) => setTransform({ rotation: value })}
              unit='deg'
            />
            <div className='grid grid-cols-2 gap-2'>
              <Button
                className='w-full'
                variant='outline'
                color='neutral'
                size='medium'
                onClick={flipHorizontal}
              >
                Flip horizontal
              </Button>
              <Button
                className='w-full'
                variant='outline'
                color='neutral'
                size='medium'
                onClick={flipVertical}
              >
                Flip vertical
              </Button>
            </div>
          </Section>
        </div>
      </aside>

      <main className='flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'>
        <div ref={containerRef} className='flex min-h-0 flex-1 items-center justify-center p-6'>
          <div
            className='relative overflow-hidden rounded-[28px] border border-(--border-neutral-light) bg-white shadow-[0_24px_80px_rgba(24,24,27,0.08)]'
            style={{
              width: STAGE_WIDTH * canvasScale,
              height: STAGE_HEIGHT * canvasScale,
            }}
          >
            <Stage
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              scaleX={canvasScale}
              scaleY={canvasScale}
            >
              <Layer>
                <Rect width={STAGE_WIDTH} height={STAGE_HEIGHT} fill='#ffffff' />

                <Group
                  ref={mapRef}
                  x={transform.x}
                  y={transform.y}
                  offsetX={MAP_FRAME_WIDTH / 2}
                  offsetY={MAP_FRAME_HEIGHT / 2}
                  rotation={transform.rotation}
                  scaleX={transform.scaleX}
                  scaleY={transform.scaleY}
                  clipFunc={clipFunc}
                  draggable
                  onDragStart={handleInteractionStart}
                  onDragEnd={handleInteractionEnd}
                  onTransformStart={handleInteractionStart}
                  onTransformEnd={handleInteractionEnd}
                >
                  {visibleMapImage && (
                    <KonvaImage
                      image={visibleMapImage}
                      width={MAP_FRAME_WIDTH}
                      height={MAP_FRAME_HEIGHT}
                      listening={false}
                      perfectDrawEnabled={false}
                    />
                  )}
                  <Rect
                    width={MAP_FRAME_WIDTH}
                    height={MAP_FRAME_HEIGHT}
                    fill='rgba(0,0,0,0.001)'
                    stroke='transparent'
                  />
                </Group>

                <Transformer
                  ref={transformerRef}
                  rotateEnabled
                  flipEnabled
                  keepRatio={false}
                  centeredScaling
                  borderStroke='#eb2f96'
                  borderStrokeWidth={1.5}
                  anchorStroke='#eb2f96'
                  anchorFill='#ffffff'
                  anchorSize={9}
                />
              </Layer>
            </Stage>
            {isMapRendering && (
              <div className='pointer-events-none absolute inset-0 flex items-center justify-center bg-white/72 backdrop-blur-[2px]'>
                <div className='flex items-center gap-3 rounded-full border border-(--border-neutral-light) bg-white/96 px-4 py-2 text-sm font-medium text-(--content-neutral-strong) shadow-sm'>
                  <span className='h-4 w-4 animate-spin rounded-full border-2 border-(--border-neutral-light) border-t-(--border-primary-default)' />
                  Updating map...
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Dialog.Root
        isOpen={isLocationModalOpen}
        onOpenChange={(open) => {
          if (!open) closeLocationModal();
        }}
        width={700}
      >
        <Dialog.Content aria-label='Select initial location'>
          <Dialog.Body className='p-0! overflow-hidden!'>
            <div className='p-6'>
              <Field label='Search location'>
                <input
                  value={draftQuery}
                  onChange={(event) => setDraftQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      const firstSuggestion = draftSuggestions[0];
                      if (firstSuggestion) {
                        selectDraftLocation(firstSuggestion);
                      }
                    }
                  }}
                  className={fieldClassName}
                  placeholder='Search location'
                />
              </Field>

              {(isDraftSearching || draftSuggestions.length > 0) && (
                <div className='mt-3 max-h-40 overflow-y-auto rounded-[18px] border border-(--border-neutral-light) bg-(--background-neutral-light)/35 p-2'>
                  {isDraftSearching ? (
                    <div className='flex items-center gap-2 px-3 py-2 text-sm text-(--content-neutral-medium)'>
                      <span className='h-4 w-4 animate-spin rounded-full border-2 border-(--border-neutral-light) border-t-(--border-primary-default)' />
                      Searching...
                    </div>
                  ) : (
                    <div className='space-y-1'>
                      {draftSuggestions.map((suggestion) => (
                        <button
                          key={suggestion.id}
                          type='button'
                          onClick={() => selectDraftLocation(suggestion)}
                          className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${
                            suggestion.id === draftLocation.id
                              ? 'bg-white font-medium text-(--content-neutral-strong) shadow-sm'
                              : 'text-(--content-neutral-medium) hover:bg-white/70'
                          }`}
                        >
                          {suggestion.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className='mt-5 overflow-hidden rounded-[12px] border border-(--border-neutral-light) bg-white'>
                <div
                  ref={modalMapRef}
                  className='relative select-none overflow-hidden bg-(--background-neutral-light)'
                  style={{ width: '100%', height: modalMapSize.height }}
                >
                  {mapEngineError && (
                    <div className='absolute inset-0 z-10 flex items-center justify-center bg-white/90 px-8 text-center text-sm leading-6 text-(--content-neutral-medium)'>
                      {mapEngineError}
                    </div>
                  )}
                </div>
              </div>

              <div className='mt-5 flex items-center justify-end gap-3'>
                <Button size='medium' variant='outline' onClick={closeLocationModal}>
                  Cancel
                </Button>
                <Button size='medium' onClick={handleApplyLocation}>
                  Select
                </Button>
              </div>
            </div>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>

      <Dialog.Root
        isOpen={isCustomStyleModalOpen}
        onOpenChange={(open) => {
          if (!open) closeCustomStyleModal();
        }}
        width={700}
      >
        <Dialog.Content>
          <Dialog.Header title='Add a custom map style' onClose={closeCustomStyleModal} />
          <Dialog.Body className='p-0!'>
            <div className='border-b border-(--border-neutral-light) px-6 py-5'>
              <p className='text-sm leading-6 text-(--content-neutral-medium)'>
                Paste an XYZ tile URL template. It must include <code>{'{z}/{x}/{y}'}</code>.
              </p>
              <label className='mt-5 block space-y-2'>
                <span className='text-sm font-medium text-(--content-neutral-strong)'>
                  Tile URL template
                </span>
                <input
                  value={customStyleUrl}
                  onChange={handleCustomStyleUrlChange}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      handleSaveCustomStyle();
                    }
                  }}
                  className={fieldClassName}
                  placeholder='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                />
              </label>
              {customStyleError && (
                <p className='mt-2 text-xs text-(--content-danger-default)'>{customStyleError}</p>
              )}
              <p className='mt-2'>Example nè:</p>
              <p>{`- https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png`}</p>
              <p>{`- https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png`}</p>
            </div>

            <div className='flex items-center justify-end gap-2 bg-(--background-neutral-light)/40 px-6 py-4'>
              <Button size='medium' variant='outline' onClick={closeCustomStyleModal}>
                Cancel
              </Button>
              <Button size='medium' onClick={handleSaveCustomStyle}>
                Save
              </Button>
            </div>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

function roundedRectPath(
  ctx: Pick<SceneContext, 'arcTo' | 'closePath' | 'moveTo'>,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

function formatCoordinate(value: number) {
  return value.toFixed(14);
}

function getMapFrameHeight(width: number) {
  return Math.max(1, Math.round((width * MAP_FRAME_HEIGHT) / MAP_FRAME_WIDTH));
}

function getDistanceInKilometers(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
) {
  const earthRadiusKm = 6371;
  const deltaLat = toRadians(endLat - startLat);
  const deltaLng = toRadians(endLng - startLng);
  const startLatRadians = toRadians(startLat);
  const endLatRadians = toRadians(endLat);
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(startLatRadians) *
      Math.cos(endLatRadians) *
      Math.sin(deltaLng / 2) *
      Math.sin(deltaLng / 2);

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getLeafletFlyDuration(distanceKm: number, zoomDelta: number) {
  if (distanceKm > 8000) return 4.2;
  if (distanceKm > 3000) return 3.6;
  if (distanceKm > 1000) return 3;
  if (distanceKm > 250) return 2.4;
  if (distanceKm > 50 || zoomDelta > 1.5) return 1.8;
  return 1.2;
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function createCanvasPreview(
  source: HTMLCanvasElement,
  width: number,
  height: number,
  pixelRatio: number,
) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * pixelRatio));
  canvas.height = Math.max(1, Math.round(height * pixelRatio));

  const context = canvas.getContext('2d');
  if (!context) return canvas;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function applyCustomMaskToCanvas(source: HTMLCanvasElement, maskImage: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;

  const context = canvas.getContext('2d');
  if (!context) return source;

  context.drawImage(source, 0, 0);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = source.width;
  maskCanvas.height = source.height;
  const maskContext = maskCanvas.getContext('2d');
  if (!maskContext) return canvas;

  maskContext.drawImage(maskImage, 0, 0, maskCanvas.width, maskCanvas.height);
  const imageData = maskContext.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
  const data = imageData.data;

  for (let index = 0; index < data.length; index += 4) {
    const luminance = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    data[index] = 0;
    data[index + 1] = 0;
    data[index + 2] = 0;
    data[index + 3] = Math.round(255 - luminance);
  }

  maskContext.putImageData(imageData, 0, 0);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(maskCanvas, 0, 0);
  context.globalCompositeOperation = 'source-over';

  return canvas;
}

function createStaticImage(canvas: HTMLCanvasElement) {
  return new Promise<{ image: HTMLImageElement; url: string }>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to create map image blob.'));
          return;
        }

        const url = URL.createObjectURL(blob);
        const image = new window.Image();
        image.onload = () => resolve({ image, url });
        image.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Failed to load static map image.'));
        };
        image.src = url;
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}

function createLeafletTileLayer(style: MapStyle, customStyles: CustomMapStyle[]) {
  const preset = getLeafletPreset(style, customStyles);
  const attribution =
    preset.attribution ??
    (preset.id === 'satellite' || preset.id === 'satellite-streets'
      ? '&copy; <a href="https://www.esri.com/">Esri</a>'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors');

  return L.tileLayer(preset.tileUrl, {
    maxZoom: preset.maxZoom ?? 19,
    subdomains: preset.subdomains,
    attribution,
    crossOrigin: true,
  });
}

function getLeafletPreset(style: MapStyle, customStyles: CustomMapStyle[]): LeafletPreset {
  const styles = buildAllLeafletPresets(customStyles);
  const fallback = LEAFLET_PRESETS[0];
  if (!fallback) {
    throw new Error('LEAFLET_PRESETS must contain at least one preset.');
  }

  return styles.find((item) => item.id === style) ?? styles[0] ?? fallback;
}

function tileXFromLng(lng: number, zoom: number) {
  const scale = 2 ** zoom;
  return ((lng + 180) / 360) * scale;
}

function tileYFromLat(lat: number, zoom: number) {
  const radians = (lat * Math.PI) / 180;
  const scale = 2 ** zoom;
  return ((1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) / 2) * scale;
}

function resolveSubdomain(subdomains: string | string[] | undefined, tileX: number, tileY: number) {
  if (!subdomains) return 'a';
  const values = Array.isArray(subdomains) ? subdomains : subdomains.split('');
  if (values.length === 0) return 'a';
  const index = Math.abs(tileX + tileY) % values.length;
  return values[index] ?? values[0];
}

function buildLeafletTileUrl(preset: LeafletPreset, zoom: number, tileX: number, tileY: number) {
  const subdomain = resolveSubdomain(preset.subdomains, tileX, tileY);
  return preset.tileUrl
    .replace('{z}', String(zoom))
    .replace('{x}', String(tileX))
    .replace('{y}', String(tileY))
    .replace('{s}', subdomain);
}

function loadTileImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load map tile: ${url}`));
    image.src = url;
  });
}

async function renderLeafletStaticCanvas({
  width,
  height,
  pixelRatio = 1,
  zoom,
  style,
  customStyles,
  location,
}: {
  width: number;
  height: number;
  pixelRatio?: number;
  zoom: number;
  style: MapStyle;
  customStyles: CustomMapStyle[];
  location: MapLocation;
}) {
  const preset = getLeafletPreset(style, customStyles);
  const renderWidth = Math.max(1, Math.round(width));
  const renderHeight = Math.max(1, Math.round(height));
  const ratio = Math.max(1, pixelRatio);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(renderWidth * ratio));
  canvas.height = Math.max(1, Math.round(renderHeight * ratio));
  const context = canvas.getContext('2d');
  if (!context) return canvas;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.scale(ratio, ratio);
  context.fillStyle = preset.background;
  context.fillRect(0, 0, renderWidth, renderHeight);

  const tileSize = 256;
  const maxZoom = preset.maxZoom ?? 19;
  const zoomLevel = Math.max(0, Math.min(maxZoom, Math.round(zoom)));
  const centerX = tileXFromLng(location.lng, zoomLevel);
  const centerY = tileYFromLat(location.lat, zoomLevel);
  const worldSize = 2 ** zoomLevel;
  const centerPixelX = centerX * tileSize;
  const centerPixelY = centerY * tileSize;
  const startPixelX = centerPixelX - renderWidth / 2;
  const startPixelY = centerPixelY - renderHeight / 2;
  const endPixelX = centerPixelX + renderWidth / 2;
  const endPixelY = centerPixelY + renderHeight / 2;
  const minTileX = Math.floor(startPixelX / tileSize);
  const maxTileX = Math.floor(endPixelX / tileSize);
  const minTileY = Math.floor(startPixelY / tileSize);
  const maxTileY = Math.floor(endPixelY / tileSize);

  const draws: Array<Promise<void>> = [];

  for (let tileY = minTileY; tileY <= maxTileY; tileY += 1) {
    if (tileY < 0 || tileY >= worldSize) continue;

    for (let tileX = minTileX; tileX <= maxTileX; tileX += 1) {
      const wrappedTileX = ((tileX % worldSize) + worldSize) % worldSize;
      const url = buildLeafletTileUrl(preset, zoomLevel, wrappedTileX, tileY);
      const drawX = tileX * tileSize - startPixelX;
      const drawY = tileY * tileSize - startPixelY;

      draws.push(
        loadTileImage(url)
          .then((image) => {
            context.drawImage(image, drawX, drawY, tileSize, tileSize);
          })
          .catch(() => undefined),
      );
    }
  }

  await Promise.all(draws);
  return canvas;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className='space-y-3 rounded-[20px] border border-(--border-neutral-light) bg-white p-4'>
      <div className={labelClassName}>{title}</div>
      <div className='space-y-3'>{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className='block space-y-2'>
      <span className={labelClassName}>{label}</span>
      {children}
    </label>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className='block space-y-2'>
      <div className={labelClassName}>{label}</div>
      {children}
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  onChange,
  unit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  unit?: string;
}) {
  const handleChange = useCallback(
    (nextValue: number | number[]) => {
      onChange(Array.isArray(nextValue) ? nextValue[0] : nextValue);
    },
    [onChange],
  );

  return (
    <Slider
      label={label}
      value={value}
      minValue={min}
      maxValue={max}
      onChange={handleChange}
      unit={unit}
      className='w-full!'
    />
  );
}

function DemoSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  isDisabled,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  isDisabled: boolean;
}) {
  const handleSelectionChange = useCallback(
    (key: Key | null) => {
      if (key) onChange(String(key) as T);
    },
    [onChange],
  );

  return (
    <Select
      label={label}
      selectedKey={value}
      onSelectionChange={handleSelectionChange}
      className='w-full! pt-1.5!'
      isDisabled={isDisabled}
    >
      {options.map((option) => (
        <SelectItem key={option.value} id={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );
}

function buildAllLeafletPresets(customStyles: CustomMapStyle[]): LeafletPreset[] {
  const customPresets = customStyles
    .map((style) => mapCustomStyleToLeafletPreset(style))
    .filter((preset): preset is LeafletPreset => preset !== null);
  return [...LEAFLET_PRESETS, ...customPresets];
}

function mapCustomStyleToLeafletPreset(style: CustomMapStyle): LeafletPreset | null {
  const tileUrl = style.styleUrl?.trim();
  if (!tileUrl) return null;
  if (!tileUrl.includes('{z}') || !tileUrl.includes('{x}') || !tileUrl.includes('{y}')) {
    return null;
  }

  return {
    id: style.id,
    label: style.label,
    tileUrl,
    maxZoom: 20,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    background: style.palette.background,
    water: style.palette.water,
    park: style.palette.park,
    arterial: style.palette.arterial,
    minor: style.palette.minor,
  };
}

function createCustomLeafletStyleFromUrl(value: string): CustomMapStyle | null {
  const tileUrl = value.trim();
  if (!tileUrl) return null;
  if (!tileUrl.includes('{z}') || !tileUrl.includes('{x}') || !tileUrl.includes('{y}')) {
    return null;
  }
  if (!/^https?:\/\//i.test(tileUrl)) return null;

  const palette = createPaletteFromUrl(tileUrl);
  const host = tileUrl
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    ?.replace(/^www\./, '');
  if (!host) return null;

  return {
    id: `custom-${slugify(host)}-${Date.now()}` as `custom-${string}`,
    label: `Custom ${host}`,
    styleUrl: tileUrl,
    palette,
    filter: undefined,
  };
}

function createPaletteFromUrl(url: string) {
  const hue = hashString(url) % 360;
  return {
    background: hslToHex(hue, 26, 92),
    water: hslToHex((hue + 190) % 360, 48, 82),
    park: hslToHex((hue + 95) % 360, 32, 80),
    arterial: '#ffffff',
    minor: hslToHex((hue + 24) % 360, 18, 70),
    label: hslToHex(hue, 36, 26),
    marker: hslToHex((hue + 12) % 360, 68, 40),
  };
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function hslToHex(hue: number, saturation: number, lightness: number) {
  const normalizedSaturation = saturation / 100;
  const normalizedLightness = lightness / 100;
  const chroma = (1 - Math.abs(2 * normalizedLightness - 1)) * normalizedSaturation;
  const middle = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match = normalizedLightness - chroma / 2;
  const [red, green, blue] =
    hue < 60
      ? [chroma, middle, 0]
      : hue < 120
        ? [middle, chroma, 0]
        : hue < 180
          ? [0, chroma, middle]
          : hue < 240
            ? [0, middle, chroma]
            : hue < 300
              ? [middle, 0, chroma]
              : [chroma, 0, middle];

  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + match) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

function MapStyleGallery({
  customStyles,
  selectedStyle,
  onSelect,
  onAddCustomStyle,
}: {
  customStyles: CustomMapStyle[];
  selectedStyle: MapStyle;
  onSelect: (value: MapStyle) => void;
  onAddCustomStyle: () => void;
}) {
  const styles = buildAllLeafletPresets(customStyles);

  return (
    <div className='space-y-2'>
      <div className={labelClassName}>Map style</div>
      <div className='grid grid-cols-3 gap-3'>
        {styles.map((preset) => (
          <button
            key={preset.id}
            type='button'
            onClick={() => onSelect(preset.id)}
            className={`min-w-0 rounded-xl border p-1 text-left transition cursor-pointer ${
              selectedStyle === preset.id
                ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
                : 'border-(--border-neutral-light) hover:bg-(--background-neutral-light)'
            }`}
          >
            <MapStylePreview preset={preset} />
            <div className='mt-1 truncate px-1 text-xs font-medium text-(--content-neutral-strong)'>
              {preset.label}
            </div>
          </button>
        ))}
        <button
          type='button'
          onClick={onAddCustomStyle}
          className='flex min-h-[94px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-(--border-neutral-light) bg-white p-2 text-center text-xs font-medium text-(--content-neutral-medium) transition hover:bg-(--background-neutral-light)'
        >
          <span className='mb-2 text-3xl leading-none text-(--content-primary-strong)'>+</span>
          Custom style
        </button>
      </div>
    </div>
  );
}

function MapStylePreview({ preset }: { preset: LeafletPreset }) {
  const palette = preset;

  return (
    <div
      className='relative h-[58px] overflow-hidden rounded-lg'
      style={{ backgroundColor: palette.background }}
    >
      <div
        className='absolute -left-4 top-2 h-9 w-20 rounded-full'
        style={{ backgroundColor: palette.water }}
      />
      <div
        className='absolute right-1 top-1 h-6 w-12 rounded-md'
        style={{ backgroundColor: preset.park }}
      />
      <div
        className='absolute left-[-8px] top-7 h-1.5 w-28 rotate-[-18deg] rounded-full'
        style={{ backgroundColor: preset.arterial }}
      />
      <div
        className='absolute left-5 top-1 h-1 w-24 rotate-36 rounded-full'
        style={{ backgroundColor: preset.minor }}
      />
    </div>
  );
}

function useImageFromDataUrl(dataUrl: string | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!dataUrl) {
      setImage(null);
      return;
    }

    let isActive = true;
    const nextImage = new Image();
    nextImage.onload = () => {
      if (isActive) setImage(nextImage);
    };
    nextImage.onerror = () => {
      if (isActive) setImage(null);
    };
    nextImage.src = dataUrl;

    return () => {
      isActive = false;
    };
  }, [dataUrl]);

  return image;
}
