import {
  type ArtworkLayerPluginDefinition,
  PLUGIN_API_VERSION,
} from '@makeit-pod/core/artwork/plugin/api';
import { MOONPHASE_ID_PREFIX } from './defaults';
import { normalizeArtworkMoonphaseLayer } from './normalize';
import { moonphasePersonalization } from './personalization';
import {
  type ArtworkMoonphaseLayer,
  isArtworkMoonphaseLayer,
  MOONPHASE_API_TYPE,
  MOONPHASE_TYPE,
} from './schema';
import { moonphaseLayerToApiConfig } from './serialize';
import { moonphaseWireSpec } from './wire';

export const moonphaseLayerDefinition = {
  kind: 'moonphase',
  type: MOONPHASE_TYPE,
  idPrefix: MOONPHASE_ID_PREFIX,
  isLayer: isArtworkMoonphaseLayer,
  extraComparatorFields: ['moonphase', 'transform.flipX', 'transform.flipY'],
  apiType: MOONPHASE_API_TYPE,
  wire: moonphaseWireSpec,
  apiVersion: PLUGIN_API_VERSION,
  fromApi: normalizeArtworkMoonphaseLayer,
  toApi: moonphaseLayerToApiConfig,
  personalization: moonphasePersonalization,
  shareable: { fields: ['moonphase', 'opacity'] },
  load: async () => ({ bake: (await import('./bake')).bakeMoonphaseLayer }),
} as const satisfies ArtworkLayerPluginDefinition<ArtworkMoonphaseLayer, 'moonphase'>;
