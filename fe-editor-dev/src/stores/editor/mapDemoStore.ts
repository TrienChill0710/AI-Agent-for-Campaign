import { create } from 'zustand';
import {
  MAP_LOCATIONS,
  type CustomMapStyle,
  type MapLocation,
  type MapMaskShape,
  type MapStyle,
} from '@/lib/editor/mapDemo';

interface MapTransformState {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

interface MapDemoState {
  searchQuery: string;
  location: MapLocation;
  suggestions: MapLocation[];
  zoom: number;
  style: MapStyle;
  customStyles: CustomMapStyle[];
  maskShape: MapMaskShape;
  customMaskDataUrl: string | null;
  transform: MapTransformState;
  setSearchQuery: (value: string) => void;
  setSuggestions: (value: MapLocation[]) => void;
  applyLocation: (location: MapLocation) => void;
  applyFirstSuggestion: () => void;
  setZoom: (value: number) => void;
  setStyle: (value: MapStyle) => void;
  addCustomStyle: (value: CustomMapStyle) => void;
  setMaskShape: (value: MapMaskShape) => void;
  setCustomMaskDataUrl: (value: string | null) => void;
  setTransform: (patch: Partial<MapTransformState>) => void;
  flipHorizontal: () => void;
  flipVertical: () => void;
}

const DEFAULT_LOCATION = MAP_LOCATIONS[0] as MapLocation;
const DEFAULT_TRANSFORM: MapTransformState = {
  x: 720,
  y: 390,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
};

function createInitialState(): Pick<
  MapDemoState,
  | 'searchQuery'
  | 'location'
  | 'suggestions'
  | 'zoom'
  | 'style'
  | 'customStyles'
  | 'maskShape'
  | 'customMaskDataUrl'
  | 'transform'
> {
  return {
    searchQuery: DEFAULT_LOCATION.name,
    location: DEFAULT_LOCATION,
    suggestions: MAP_LOCATIONS.slice(0, 6),
    zoom: 11,
    style: 'streets',
    customStyles: [],
    maskShape: 'rectangle',
    customMaskDataUrl: null,
    transform: DEFAULT_TRANSFORM,
  };
}

export const useMapDemoStore = create<MapDemoState>((set, get) => ({
  ...createInitialState(),

  setSearchQuery: (value) =>
    set({
      searchQuery: value,
    }),
  setSuggestions: (value) => set({ suggestions: value }),
  applyLocation: (location) =>
    set({
      location,
      searchQuery: location.name,
    }),
  applyFirstSuggestion: () => {
    const [first] = get().suggestions;
    if (!first) return;
    get().applyLocation(first);
  },
  setZoom: (value) => set({ zoom: value }),
  setStyle: (value) => set({ style: value }),
  addCustomStyle: (value) =>
    set((state) => ({
      customStyles: [
        ...state.customStyles.filter(
          (style) => style.id !== value.id && style.styleUrl !== value.styleUrl,
        ),
        value,
      ],
      style: value.id,
    })),
  setMaskShape: (value) => set({ maskShape: value }),
  setCustomMaskDataUrl: (value) =>
    set({
      customMaskDataUrl: value,
      maskShape: value ? 'custom' : get().maskShape,
    }),
  setTransform: (patch) =>
    set((state) => ({
      transform: { ...state.transform, ...patch },
    })),
  flipHorizontal: () =>
    set((state) => ({
      transform: {
        ...state.transform,
        scaleX: state.transform.scaleX * -1,
      },
    })),
  flipVertical: () =>
    set((state) => ({
      transform: {
        ...state.transform,
        scaleY: state.transform.scaleY * -1,
      },
    })),
}));
