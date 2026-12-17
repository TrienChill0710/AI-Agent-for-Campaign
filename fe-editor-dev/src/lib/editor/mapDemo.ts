export type BuiltInMapStyle =
  | 'standard'
  | 'streets'
  | 'outdoors'
  | 'light'
  | 'dark'
  | 'satellite'
  | 'satellite-streets'
  | 'navigation-day'
  | 'navigation-night';
export type MapStyle = BuiltInMapStyle | `custom-${string}`;
export type MapMaskShape = 'rectangle' | 'rounded' | 'circle' | 'arch' | 'custom';

export interface MapLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface MapRenderConfig {
  width: number;
  height: number;
  pixelRatio?: number;
  zoom: number;
  style: MapStyle;
  location: MapLocation;
  customStyles?: CustomMapStyle[];
}

export interface MapStyleFilter {
  grayscale?: number;
  sepia?: number;
  saturate?: number;
  hueRotate?: number;
  brightness?: number;
  contrast?: number;
  invert?: number;
  tint?: string;
  tintOpacity?: number;
  tintBlendMode?: GlobalCompositeOperation;
}

export interface MapStyleDefinition {
  id: MapStyle;
  label: string;
  palette: StylePalette;
  filter?: MapStyleFilter;
  tileSource?: 'osm' | 'satellite';
  styleUrl?: string;
}

export interface CustomMapStyle extends MapStyleDefinition {
  id: `custom-${string}`;
  styleUrl: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface MapboxGeocodeFeature {
  id?: string;
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    mapbox_id?: string;
    name_preferred?: string;
    name?: string;
    full_address?: string;
    place_formatted?: string;
  };
}

interface MapboxGeocodeResponse {
  features?: MapboxGeocodeFeature[];
}

const TILE_IMAGE_CACHE_LIMIT = 256;
const tileImageCache = new Map<string, Promise<HTMLImageElement>>();

type StylePalette = {
  background: string;
  water: string;
  park: string;
  arterial: string;
  minor: string;
  label: string;
  marker: string;
};

export const MAP_LOCATIONS: MapLocation[] = [
  { id: 'new-york', name: 'New York, USA', lat: 40.7127281, lng: -74.0060152 },
  { id: 'hanoi', name: 'Hà Nội, Việt Nam', lat: 21.0277644, lng: 105.8341598 },
  { id: 'paris', name: 'Paris, France', lat: 48.856614, lng: 2.3522219 },
  { id: 'london', name: 'London, UK', lat: 51.5073509, lng: -0.1277583 },
  { id: 'tokyo', name: 'Tokyo, Japan', lat: 35.6894875, lng: 139.6917064 },
  {
    id: 'sydney',
    name: 'Sydney, Australia',
    lat: -33.8688197,
    lng: 151.2092955,
  },
  { id: 'bali', name: 'Bali, Indonesia', lat: -8.3405389, lng: 115.0919509 },
  {
    id: 'saigon',
    name: 'Ho Chi Minh City, Vietnam',
    lat: 10.776264,
    lng: 106.694936,
  },
  {
    id: 'san-francisco',
    name: 'San Francisco, USA',
    lat: 37.7749295,
    lng: -122.4194155,
  },
  { id: 'rome', name: 'Rome, Italy', lat: 41.9027835, lng: 12.4963655 },
  {
    id: 'reykjavik',
    name: 'Reykjavik, Iceland',
    lat: 64.145981,
    lng: -21.9422367,
  },
];

export const BUILT_IN_MAP_STYLES: MapStyleDefinition[] = [
  {
    id: 'streets',
    label: 'Streets',
    styleUrl: 'mapbox://styles/mapbox/streets-v12',
    palette: {
      background: '#ede9e3',
      water: '#aedaf2',
      park: '#c8e2a8',
      arterial: '#ffffff',
      minor: '#f4ede1',
      label: '#4a4a4a',
      marker: '#314ccd',
    },
  },
  {
    id: 'standard',
    label: 'Standard',
    styleUrl: 'mapbox://styles/mapbox/standard',
    palette: {
      background: '#ede5d3',
      water: '#a8cce8',
      park: '#cfe3ad',
      arterial: '#ffffff',
      minor: '#f2eadd',
      label: '#3d3d3d',
      marker: '#357afe',
    },
  },

  {
    id: 'outdoors',
    label: 'Outdoors',
    styleUrl: 'mapbox://styles/mapbox/outdoors-v12',
    palette: {
      background: '#efe9d4',
      water: '#a7d3ef',
      park: '#bfd99d',
      arterial: '#ffffff',
      minor: '#f0e8d2',
      label: '#3f3f3f',
      marker: '#2e7d32',
    },
  },
  {
    id: 'light',
    label: 'Light',
    styleUrl: 'mapbox://styles/mapbox/light-v11',
    palette: {
      background: '#f8f4f0',
      water: '#cdd7df',
      park: '#e2e8e0',
      arterial: '#ffffff',
      minor: '#ece6e0',
      label: '#7a7a7a',
      marker: '#5b5b5b',
    },
  },
  {
    id: 'dark',
    label: 'Dark',
    styleUrl: 'mapbox://styles/mapbox/dark-v11',
    palette: {
      background: '#1c2025',
      water: '#2c3742',
      park: '#232a30',
      arterial: '#4a5057',
      minor: '#2a2f35',
      label: '#b3b9c2',
      marker: '#f8fafc',
    },
  },
  {
    id: 'satellite',
    label: 'Satellite',
    styleUrl: 'mapbox://styles/mapbox/satellite-v9',
    palette: {
      background: '#2a3d29',
      water: '#16334a',
      park: '#466b3d',
      arterial: '#aaaaaa',
      minor: '#777777',
      label: '#ffffff',
      marker: '#ffffff',
    },
  },
  {
    id: 'satellite-streets',
    label: 'Satellite Streets',
    styleUrl: 'mapbox://styles/mapbox/satellite-streets-v12',
    palette: {
      background: '#2c3a2c',
      water: '#1c3a52',
      park: '#4f6e44',
      arterial: '#f0f0f0',
      minor: '#b0b0b0',
      label: '#ffffff',
      marker: '#ffffff',
    },
  },
  {
    id: 'navigation-day',
    label: 'Navigation Day',
    styleUrl: 'mapbox://styles/mapbox/navigation-day-v1',
    palette: {
      background: '#f4ecdc',
      water: '#cce5ff',
      park: '#ddeed5',
      arterial: '#ffe9a8',
      minor: '#ffffff',
      label: '#333333',
      marker: '#226bff',
    },
  },
  {
    id: 'navigation-night',
    label: 'Navigation Night',
    styleUrl: 'mapbox://styles/mapbox/navigation-night-v1',
    palette: {
      background: '#1f2731',
      water: '#142235',
      park: '#1c2a32',
      arterial: '#f3c75e',
      minor: '#2f3c4a',
      label: '#d6dfeb',
      marker: '#5d9efb',
    },
  },
];

const DEFAULT_MAP_STYLE = BUILT_IN_MAP_STYLES[0] as MapStyleDefinition;

function createSeededRandom(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;

  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function locationSeed(location: MapLocation, zoom: number) {
  return Math.round((location.lat + 90) * 1000 + (location.lng + 180) * 1000 + zoom * 137);
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

function drawWater(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: StylePalette,
  random: () => number,
) {
  ctx.fillStyle = palette.water;
  for (let index = 0; index < 2; index += 1) {
    const startX = width * (0.08 + random() * 0.7);
    const startY = height * (0.06 + random() * 0.72);
    const waveWidth = width * (0.16 + random() * 0.18);
    const waveHeight = height * (0.1 + random() * 0.14);

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      startX + waveWidth * 0.25,
      startY - waveHeight * 0.45,
      startX + waveWidth * 0.7,
      startY + waveHeight * 0.22,
      startX + waveWidth,
      startY - waveHeight * 0.08,
    );
    ctx.bezierCurveTo(
      startX + waveWidth * 0.84,
      startY + waveHeight * 0.5,
      startX + waveWidth * 0.3,
      startY + waveHeight * 0.78,
      startX,
      startY + waveHeight,
    );
    ctx.closePath();
    ctx.fill();
  }
}

function drawParks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: StylePalette,
  random: () => number,
) {
  ctx.fillStyle = palette.park;

  for (let index = 0; index < 5; index += 1) {
    const x = width * (0.06 + random() * 0.82);
    const y = height * (0.08 + random() * 0.78);
    const parkWidth = width * (0.12 + random() * 0.12);
    const parkHeight = height * (0.07 + random() * 0.11);
    roundedRectPath(ctx, x, y, parkWidth, parkHeight, Math.min(18, parkHeight * 0.3));
    ctx.fill();
  }
}

function drawRoadGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: StylePalette,
  zoom: number,
  random: () => number,
) {
  const majorSpacing = Math.max(54, 120 - zoom * 8);
  const minorSpacing = Math.max(26, 68 - zoom * 4);
  const originX = (random() - 0.5) * majorSpacing;
  const originY = (random() - 0.5) * majorSpacing;

  ctx.lineCap = 'round';

  ctx.strokeStyle = palette.minor;
  ctx.lineWidth = 2;
  for (let x = originX; x < width + minorSpacing; x += minorSpacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 10, height * 0.25, x - 8, height * 0.7, x + 6, height);
    ctx.stroke();
  }

  for (let y = originY; y < height + minorSpacing; y += minorSpacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * 0.28, y + 8, width * 0.72, y - 10, width, y + 4);
    ctx.stroke();
  }

  ctx.strokeStyle = palette.arterial;
  ctx.lineWidth = 5;
  for (let x = originX; x < width + majorSpacing; x += majorSpacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 20, height * 0.3, x + 18, height * 0.64, x - 8, height);
    ctx.stroke();
  }

  for (let y = originY; y < height + majorSpacing; y += majorSpacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * 0.22, y - 16, width * 0.66, y + 14, width, y - 10);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 1.1;
  for (let x = originX; x < width + majorSpacing; x += majorSpacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 20, height * 0.3, x + 18, height * 0.64, x - 8, height);
    ctx.stroke();
  }
}

function drawLabels(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: StylePalette,
  zoom: number,
) {
  ctx.fillStyle = palette.label;
  ctx.font = '500 12px Inter, sans-serif';
  ctx.fillText(`Zoom ${zoom}`, width - 76, 34);

  ctx.font = '500 11px Inter, sans-serif';
  ctx.globalAlpha = 0.74;
  ctx.fillText('Special place', width / 2 + 18, height / 2 - 18);
  ctx.globalAlpha = 1;
}

export function findMapSuggestions(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return MAP_LOCATIONS.slice(0, 6);

  return MAP_LOCATIONS.filter((location) => location.name.toLowerCase().includes(normalized)).slice(
    0,
    6,
  );
}

export async function searchOsmLocations(query: string) {
  const normalized = query.trim();
  if (!normalized) return MAP_LOCATIONS.slice(0, 6);

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', normalized);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '6');

    const response = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Nominatim search failed with status ${response.status}`);
    }

    const results = (await response.json()) as NominatimResult[];

    return results.map((item) => ({
      id: String(item.place_id),
      name: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }));
  } catch {
    return findMapSuggestions(normalized);
  }
}

export async function searchMapLocations(query: string) {
  const normalized = query.trim();
  if (!normalized) return MAP_LOCATIONS.slice(0, 6);

  const mapboxAccessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
  if (mapboxAccessToken) {
    try {
      const url = new URL('https://api.mapbox.com/search/geocode/v6/forward');
      url.searchParams.set('q', normalized);
      url.searchParams.set('access_token', mapboxAccessToken);
      url.searchParams.set('autocomplete', 'true');
      url.searchParams.set('limit', '6');

      const response = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Mapbox geocoding failed with status ${response.status}`);
      }

      const results = (await response.json()) as MapboxGeocodeResponse;
      const features = results.features ?? [];

      const mapboxLocations = features.flatMap((feature) => {
        const coordinates = feature.geometry?.coordinates;
        if (!coordinates) return [];

        const [lng, lat] = coordinates;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];

        const name = formatMapboxLocationName(feature);
        return [
          {
            id: feature.properties?.mapbox_id ?? feature.id ?? `${lat},${lng}`,
            name,
            lat,
            lng,
          },
        ];
      });

      if (mapboxLocations.length > 0) return mapboxLocations;
    } catch {
      // Fall through to the free provider/local demo data below.
    }
  }

  return searchOsmLocations(normalized);
}

function formatMapboxLocationName(feature: MapboxGeocodeFeature) {
  const preferredName = feature.properties?.name_preferred ?? feature.properties?.name;
  const fullAddress = feature.properties?.full_address;
  if (fullAddress) return fullAddress;

  const place = feature.properties?.place_formatted;
  if (preferredName && place) return `${preferredName}, ${place}`;
  return preferredName ?? place ?? 'Selected location';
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

function lngFromTileX(tileX: number, zoom: number) {
  const scale = 2 ** zoom;
  return (tileX / scale) * 360 - 180;
}

function latFromTileY(tileY: number, zoom: number) {
  const scale = 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * tileY) / scale;
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
}

export function shiftMapLocation(
  location: MapLocation,
  zoom: number,
  deltaX: number,
  deltaY: number,
) {
  const pixelTileSize = 256;
  const centerTileX = tileXFromLng(location.lng, zoom);
  const centerTileY = tileYFromLat(location.lat, zoom);

  return {
    ...location,
    lng: lngFromTileX(centerTileX - deltaX / pixelTileSize, zoom),
    lat: latFromTileY(centerTileY - deltaY / pixelTileSize, zoom),
  };
}

function loadImage(url: string) {
  const cachedImage = tileImageCache.get(url);
  if (cachedImage) return cachedImage;

  const imagePromise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    image.src = url;
  });

  tileImageCache.set(url, imagePromise);
  if (tileImageCache.size > TILE_IMAGE_CACHE_LIMIT) {
    const firstKey = tileImageCache.keys().next().value;
    if (firstKey) tileImageCache.delete(firstKey);
  }

  imagePromise.catch(() => {
    if (tileImageCache.get(url) === imagePromise) {
      tileImageCache.delete(url);
    }
  });

  return imagePromise;
}

export function getMapStyleDefinition(style: MapStyle, customStyles: CustomMapStyle[] = []) {
  return (
    customStyles.find((item) => item.id === style) ??
    BUILT_IN_MAP_STYLES.find((item) => item.id === style) ??
    DEFAULT_MAP_STYLE
  );
}

function buildCanvasFilter(filter?: MapStyleFilter) {
  if (!filter) return 'none';

  const values = [
    filter.grayscale !== undefined ? `grayscale(${filter.grayscale})` : '',
    filter.sepia !== undefined ? `sepia(${filter.sepia})` : '',
    filter.saturate !== undefined ? `saturate(${filter.saturate})` : '',
    filter.hueRotate !== undefined ? `hue-rotate(${filter.hueRotate}deg)` : '',
    filter.brightness !== undefined ? `brightness(${filter.brightness})` : '',
    filter.contrast !== undefined ? `contrast(${filter.contrast})` : '',
    filter.invert !== undefined ? `invert(${filter.invert})` : '',
  ].filter(Boolean);

  return values.length > 0 ? values.join(' ') : 'none';
}

function applyRasterStyle(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  styleDefinition: MapStyleDefinition,
) {
  const filter = buildCanvasFilter(styleDefinition.filter);
  if (filter !== 'none') {
    const source = document.createElement('canvas');
    source.width = canvas.width;
    source.height = canvas.height;
    const sourceContext = source.getContext('2d');

    if (sourceContext) {
      sourceContext.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.filter = filter;
      ctx.drawImage(source, 0, 0);
      ctx.restore();
    }
  }

  const tint = styleDefinition.filter?.tint;
  const tintOpacity = styleDefinition.filter?.tintOpacity ?? 0;
  if (tint && tintOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, tintOpacity));
    ctx.globalCompositeOperation = styleDefinition.filter?.tintBlendMode ?? 'source-atop';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
}

function getTileUrl(
  styleDefinition: MapStyleDefinition,
  zoom: number,
  tileX: number,
  tileY: number,
) {
  const mapboxTileUrl = getMapboxTileUrl(styleDefinition.styleUrl, zoom, tileX, tileY);
  if (mapboxTileUrl) return mapboxTileUrl;

  if (styleDefinition.tileSource === 'satellite') {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${tileY}/${tileX}`;
  }

  return `https://tile.openstreetmap.org/${zoom}/${tileX}/${tileY}.png`;
}

function getMapboxTileUrl(
  styleUrl: string | undefined,
  zoom: number,
  tileX: number,
  tileY: number,
) {
  if (!styleUrl) return null;

  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
  if (!accessToken) return null;

  const match = /^mapbox:\/\/styles\/([^/]+)\/([^/]+)(\/draft)?$/i.exec(styleUrl);
  if (!match) return null;

  const username = encodeURIComponent(match[1] ?? '');
  const styleId = encodeURIComponent(match[2] ?? '');
  const draftParam = match[3] ? '&draft=true' : '';

  return `https://api.mapbox.com/styles/v1/${username}/${styleId}/tiles/256/${zoom}/${tileX}/${tileY}?access_token=${encodeURIComponent(accessToken)}${draftParam}`;
}

export function renderMapCanvas(config: MapRenderConfig) {
  const canvas = document.createElement('canvas');
  const pixelRatio = normalizePixelRatio(config.pixelRatio);
  const renderWidth = Math.max(1, Math.round(config.width));
  const renderHeight = Math.max(1, Math.round(config.height));
  canvas.width = Math.max(1, Math.round(renderWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round(renderHeight * pixelRatio));

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const styleDefinition = getMapStyleDefinition(config.style, config.customStyles);
  const palette = styleDefinition.palette;
  const random = createSeededRandom(locationSeed(config.location, config.zoom));

  ctx.scale(pixelRatio, pixelRatio);
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, renderWidth, renderHeight);

  drawWater(ctx, renderWidth, renderHeight, palette, random);
  drawParks(ctx, renderWidth, renderHeight, palette, random);
  drawRoadGrid(ctx, renderWidth, renderHeight, palette, config.zoom, random);
  drawLabels(ctx, renderWidth, renderHeight, palette, config.zoom);

  ctx.setTransform(1, 0, 0, 1, 0, 0);

  return canvas;
}

function resolveMapboxStaticStyle(styleDefinition: MapStyleDefinition) {
  if (styleDefinition.styleUrl) {
    const match = /^mapbox:\/\/styles\/([^/]+)\/([^/]+)(\/draft)?$/i.exec(styleDefinition.styleUrl);
    if (match) {
      return {
        username: match[1] ?? 'mapbox',
        styleId: match[2] ?? 'streets-v12',
        draft: Boolean(match[3]),
      };
    }
  }

  return { username: 'mapbox', styleId: 'streets-v12', draft: false };
}

function buildMapboxStaticImageUrl(
  styleDefinition: MapStyleDefinition,
  width: number,
  height: number,
  location: MapLocation,
  zoom: number,
  accessToken: string,
) {
  const { username, styleId, draft } = resolveMapboxStaticStyle(styleDefinition);
  const clampedWidth = Math.max(1, Math.min(1280, Math.round(width)));
  const clampedHeight = Math.max(1, Math.min(1280, Math.round(height)));
  const clampedZoom = Math.max(0, Math.min(22, zoom));

  const params = new URLSearchParams({
    access_token: accessToken,
    logo: 'false',
    attribution: 'false',
    //Lưu ý pháp lý
  });
  if (draft) params.set('draft', 'true');

  const path = `${location.lng},${location.lat},${clampedZoom}`;
  const size = `${clampedWidth}x${clampedHeight}@2x`;

  return `https://api.mapbox.com/styles/v1/${encodeURIComponent(username)}/${encodeURIComponent(
    styleId,
  )}/static/${path}/${size}?${params.toString()}`;
}

export async function renderStaticMapCanvas(config: MapRenderConfig) {
  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    throw new Error('Missing NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN.');
  }

  const canvas = document.createElement('canvas');
  const pixelRatio = normalizePixelRatio(config.pixelRatio);
  const renderWidth = Math.max(1, Math.round(config.width));
  const renderHeight = Math.max(1, Math.round(config.height));
  canvas.width = Math.max(1, Math.round(renderWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round(renderHeight * pixelRatio));

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const styleDefinition = getMapStyleDefinition(config.style, config.customStyles);

  ctx.fillStyle = styleDefinition.palette.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  try {
    const url = buildMapboxStaticImageUrl(
      styleDefinition,
      renderWidth,
      renderHeight,
      config.location,
      config.zoom,
      accessToken,
    );
    const image = await loadImage(url);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    applyRasterStyle(ctx, canvas, styleDefinition);
    return canvas;
  } catch {
    throw new Error('Failed to render Mapbox static map image.');
  }
}

export async function renderLiveMapCanvas(config: MapRenderConfig) {
  const canvas = document.createElement('canvas');
  const pixelRatio = normalizePixelRatio(config.pixelRatio);
  const renderWidth = Math.max(1, Math.round(config.width));
  const renderHeight = Math.max(1, Math.round(config.height));
  canvas.width = Math.max(1, Math.round(renderWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round(renderHeight * pixelRatio));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const tileSize = 256;
  const centerX = tileXFromLng(config.location.lng, config.zoom);
  const centerY = tileYFromLat(config.location.lat, config.zoom);
  const startTileX = Math.floor(centerX - renderWidth / tileSize / 2) - 1;
  const startTileY = Math.floor(centerY - renderHeight / tileSize / 2) - 1;
  const endTileX = Math.ceil(centerX + renderWidth / tileSize / 2) + 1;
  const endTileY = Math.ceil(centerY + renderHeight / tileSize / 2) + 1;
  const worldSize = 2 ** config.zoom;
  const offsetX = renderWidth / 2 - (centerX - Math.floor(centerX)) * tileSize;
  const offsetY = renderHeight / 2 - (centerY - Math.floor(centerY)) * tileSize;

  const styleDefinition = getMapStyleDefinition(config.style, config.customStyles);

  ctx.scale(pixelRatio, pixelRatio);
  ctx.fillStyle = styleDefinition.palette.background;
  ctx.fillRect(0, 0, renderWidth, renderHeight);

  try {
    const tilePromises: Array<Promise<{ image: HTMLImageElement; tileX: number; tileY: number }>> =
      [];

    for (let tileY = startTileY; tileY <= endTileY; tileY += 1) {
      if (tileY < 0 || tileY >= worldSize) continue;

      for (let tileX = startTileX; tileX <= endTileX; tileX += 1) {
        const wrappedTileX = ((tileX % worldSize) + worldSize) % worldSize;
        const url = getTileUrl(styleDefinition, config.zoom, wrappedTileX, tileY);
        tilePromises.push(
          loadImage(url).then((image) => ({
            image,
            tileX,
            tileY,
          })),
        );
      }
    }

    const tiles = await Promise.all(tilePromises);

    for (const tile of tiles) {
      const drawX = Math.round(offsetX + (tile.tileX - Math.floor(centerX)) * tileSize);
      const drawY = Math.round(offsetY + (tile.tileY - Math.floor(centerY)) * tileSize);
      ctx.drawImage(tile.image, drawX, drawY, tileSize, tileSize);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    applyRasterStyle(ctx, canvas, styleDefinition);

    return canvas;
  } catch {
    return renderMapCanvas(config);
  }
}

function normalizePixelRatio(value: number | undefined) {
  if (!value || !Number.isFinite(value)) return 1;
  return Math.min(3, Math.max(1, value));
}
