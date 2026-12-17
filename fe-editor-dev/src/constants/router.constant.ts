import type { IRouter } from '@/interfaces/router.interface';

export type Routers = typeof routers;
const _createRouters = <T extends Record<string, IRouter>>(routers: T) => routers;

const routers = {
  notFound: {
    router: '/not-found',
    pattern: '/not-found',
    private: false,
    role: undefined,
  },
  home: {
    router: '/',
    pattern: '/',
    private: true,
    role: undefined,
  },
  mockup: {
    router: '/mockup',
    pattern: '/mockup',
    private: undefined,
    role: undefined,
  },
  clipartLibrary: {
    router: '/assets/clipart',
    pattern: '/assets/clipart',
    private: true,
    role: undefined,
  },
  assets: {
    router: '/assets',
    pattern: '/assets',
    private: true,
    role: undefined,
  },
  vector: {
    router: '/assets/vector',
    pattern: '/assets/vector',
    private: true,
    role: undefined,
  },
  font: {
    router: '/assets/font',
    pattern: '/assets/font',
    private: true,
    role: undefined,
  },
  color: {
    router: '/assets/color',
    pattern: '/assets/color',
    private: true,
    role: undefined,
  },
  colorDetail: {
    router: (id: number | string) => `/assets/color/${id}`,
    pattern: '/assets/color/:id',
    private: true,
    role: undefined,
  },
  paletteDetail: {
    router: (folderId: number | string, paletteId: number | string) =>
      `/assets/color/${folderId}/palette/${paletteId}`,
    pattern: '/assets/color/:id/palette/:paletteId',
    private: true,
    role: undefined,
  },
  pattern: {
    router: '/assets/pattern',
    pattern: '/assets/pattern',
    private: true,
    role: undefined,
  },
  patternDetail: {
    router: (id: number | string) => `/assets/pattern/${id}`,
    pattern: '/assets/pattern/:id',
    private: true,
    role: undefined,
  },
  patternCollectionDetail: {
    router: (folderId: number | string, collectionId: number | string) =>
      `/assets/pattern/${folderId}/collection/${collectionId}`,
    pattern: '/assets/pattern/:id/collection/:collectionId',
    private: true,
    role: undefined,
  },
  fontDetail: {
    router: (id: number | string) => `/assets/font/${id}`,
    pattern: '/assets/font/:id',
    private: true,
    role: undefined,
  },
  fontCollectionDetail: {
    router: (folderId: number | string, collectionId: number | string) =>
      `/assets/font/${folderId}/collection/${collectionId}`,
    pattern: '/assets/font/:id/collection/:collectionId',
    private: true,
    role: undefined,
  },
  vectorDetail: {
    router: (id: number | string) => `/assets/vector/${id}`,
    pattern: '/assets/vector/:id',
    private: true,
    role: undefined,
  },
  vectorCollectionDetail: {
    router: (folderId: number | string, collectionId: number | string) =>
      `/assets/vector/${folderId}/collection/${collectionId}`,
    pattern: '/assets/vector/:id/collection/:collectionId',
    private: true,
    role: undefined,
  },
  character: {
    router: '/assets/character',
    pattern: '/assets/character',
    private: true,
    role: undefined,
  },
  characterFolder: {
    router: (id: number | string) => `/assets/character/${id}`,
    pattern: '/assets/character/:id',
    private: true,
    role: undefined,
  },
  libraryDetail: {
    router: (id: number | string) => `/assets/clipart/${id}`,
    pattern: '/assets/clipart/:id',
    private: true,
    role: undefined,
  },
  collectionDetail: {
    router: (libraryId: number | string, collectionId: number | string) =>
      `/assets/clipart/${libraryId}/collection/${collectionId}`,
    pattern: '/assets/clipart/:libraryId/collection/:collectionId',
    private: true,
    role: undefined,
  },
  editorMockup: {
    router: (id: number | string) => `/mockup/editor/${id}`,
    pattern: '/mockup/editor/:id',
    private: true,
    role: undefined,
  },
  login: {
    router: '/login',
    pattern: '/login',
    private: undefined,
    role: undefined,
  },
  listOrder: {
    router: '/order',
    pattern: '/order',
    private: true,
    role: undefined,
  },
  campaign: {
    router: '/campaign',
    pattern: '/campaign',
    private: true,
    role: undefined,
  },
  artwork: {
    router: '/artwork',
    pattern: '/artwork',
    private: true,
    role: undefined,
  },
  artworkFolder: {
    router: (id: number | string) => `/artwork/folder/${id}`,
    pattern: '/artwork/folder/:id',
    private: true,
    role: undefined,
  },
  artworkEditor: {
    router: (id: number | string) => `/artwork/editor/${id}`,
    pattern: '/artwork/editor/:id',
    private: true,
    role: undefined,
  },
  system: {
    router: '/system',
    pattern: '/system',
    private: true,
    role: undefined,
  },
  storefrontSettings: {
    router: '/storefront-settings',
    pattern: '/storefront-settings',
    private: true,
    role: undefined,
  },
  plugins: {
    router: '/plugins',
    pattern: '/plugins',
    private: true,
    role: undefined,
  },
  pricing: {
    router: '/pricing',
    pattern: '/pricing',
    private: true,
    role: undefined,
  },
  billingCallback: {
    // Must match the Return URL registered on the Shopify app side exactly.
    // Deliberately not private: the page's own `confirm` call is authenticated
    // by the session cookie; a middleware bounce to /login here would lose the
    // Shopify return context entirely, whereas a failed confirm still shows a
    // recoverable error with state reconcilable from /pricing.
    router: '/billing/callback',
    pattern: '/billing/callback',
    private: false,
    role: undefined,
  },
  canvaCallback: {
    router: '/integrations/canva/callback',
    pattern: '/integrations/canva/callback',
    private: false,
    role: undefined,
  },
  settingsIntegration: {
    router: '/settings/integration',
    pattern: '/settings/integration',
    private: true,
    role: undefined,
  },
  fioraCallback: {
    router: '/integrations/fiora/callback',
    pattern: '/integrations/fiora/callback',
    private: false,
    role: undefined,
  },
  partnerAuthorize: {
    // Not private: the page sends a logged-out shop to /login itself, keeping
    // the full query (client_id, redirect_uri, state) for the way back.
    router: '/oauth/authorize',
    pattern: '/oauth/authorize',
    private: false,
    role: undefined,
  },
} satisfies Record<string, IRouter>;
export default routers;

export const routesConstant = {
  mockup: '/mockup',
  assets: '/assets',
  clipartLibrary: '/assets/clipart',
  vector: '/assets/vector',
  font: '/assets/font',
  color: '/assets/color',
  colorDetail: (id: number | string) => `/assets/color/${id}`,
  paletteDetail: (folderId: number | string, paletteId: number | string) =>
    `/assets/color/${folderId}/palette/${paletteId}`,
  pattern: '/assets/pattern',
  patternDetail: (id: number | string) => `/assets/pattern/${id}`,
  patternCollectionDetail: (folderId: number | string, collectionId: number | string) =>
    `/assets/pattern/${folderId}/collection/${collectionId}`,
  fontDetail: (id: number | string) => `/assets/font/${id}`,
  fontCollectionDetail: (folderId: number | string, collectionId: number | string) =>
    `/assets/font/${folderId}/collection/${collectionId}`,
  vectorDetail: (id: number | string) => `/assets/vector/${id}`,
  vectorCollectionDetail: (folderId: number | string, collectionId: number | string) =>
    `/assets/vector/${folderId}/collection/${collectionId}`,
  character: '/assets/character',
  characterFolder: (id: number | string) => `/assets/character/${id}`,
  libraryDetail: (id: number | string) => `/assets/clipart/${id}`,
  collectionDetail: (libraryId: number | string, collectionId: number | string) =>
    `/assets/clipart/${libraryId}/collection/${collectionId}`,
  editorMockup: (id: number | string) => `/mockup/editor/${id}`,
  artwork: '/artwork',
  artworkFolder: (id: number | string) => `/artwork/folder/${id}`,
  artworkEditor: (id: number | string) => `/artwork/editor/${id}`,
  campaign: '/campaign',
  campaignDetail: (id: number | string) => `/campaign/${id}`,
  storefrontSettings: '/storefront-settings',
  dashBoardShopify: process.env.NEXT_PUBLIC_SHOPIFY_DASHBOARD_URL || '',
};
