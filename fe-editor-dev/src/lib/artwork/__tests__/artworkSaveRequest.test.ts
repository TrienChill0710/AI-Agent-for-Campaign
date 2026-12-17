import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import {
  type ArtworkImageLayer,
  isArtworkImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import type { CreateArtworkDto, UpdateArtworkDto } from '@/lib/api/types.gen';
import { isContentUnchangedSince, sendArtworkSave } from '@/lib/artwork/artworkSaveRequest';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

const api = vi.hoisted(() => ({ update: vi.fn(), create: vi.fn() }));

vi.mock('@/lib/api/sdk.gen', () => ({
  ArtWork: { artworkControllerUpdate: api.update, artworkControllerCreate: api.create },
}));
vi.mock('@/lib/artwork/artworkThumbnail', () => ({
  uploadArtworkThumbnail: vi.fn().mockResolvedValue(undefined),
}));

const store = () => useArtworkEditorStore.getState();

function image(id: string, config: Record<string, unknown>): ArtworkImageLayer {
  return {
    ...createDefaultArtworkImageLayer({
      x: 0,
      y: 0,
      zCoordinate: 1,
      src: 'https://cdn.test/a.png',
    }),
    id,
    config,
  };
}

type PersistedLayer = { type?: string; personalization?: Record<string, unknown> };

function sentImagePersonalizations(layouts: Array<{ layers?: unknown[] }> | undefined) {
  return (layouts ?? [])
    .flatMap((item) => (item.layers ?? []) as PersistedLayer[])
    .filter((layer) => layer.type === 'DYNAMIC_IMAGE')
    .map((layer) => layer.personalization);
}

const SENT_DYNAMIC_OFF = { enabled: false, collectionIds: [] };

const DYNAMIC_OFF = { dynamic: true, allowUpload: false, selectedCollections: [11, 12] };

beforeEach(() => {
  api.update.mockReset().mockResolvedValue({ data: { data: { id: 5 } } });
  api.create.mockReset().mockResolvedValue({ data: { data: { id: 6 } } });
  store().hydrateDocument({
    pages: [
      {
        id: 1,
        name: 'Page 1',
        sortOrder: 0,
        layoutItems: [layout({ id: 'board-1', layers: [image('img-1', DYNAMIC_OFF)] })],
      },
      {
        id: 2,
        name: 'Page 2',
        sortOrder: 1,
        layoutItems: [layout({ id: 'board-2', layers: [image('img-2', DYNAMIC_OFF)] })],
      },
    ],
  });
});

describe('sendArtworkSave — personalize reset', () => {
  it('sends the dirty page with the switched-off settings cleared and keeps the store in step', async () => {
    store().markPageDirty(1);

    const result = await sendArtworkSave(5, 'A');

    const body = api.update.mock.calls[0][0].body as UpdateArtworkDto;
    expect(sentImagePersonalizations(body.layouts)).toHaveLength(1);
    expect(sentImagePersonalizations(body.layouts)[0]).toMatchObject(SENT_DYNAMIC_OFF);
    expect(
      findLayerInLayout(
        artworkLayerSet,
        store().layoutItems,
        'board-1',
        'img-1',
        isArtworkImageLayer,
      )?.config,
    ).toEqual({
      dynamic: true,
      allowUpload: false,
      selectedCollections: [],
    });
    expect(
      findLayerInLayout(
        artworkLayerSet,
        store().pageContents[2] ?? [],
        'board-2',
        'img-2',
        isArtworkImageLayer,
      )?.config,
    ).toEqual({
      dynamic: true,
      allowUpload: false,
      selectedCollections: [],
    });
    expect(result.savedPageIds).toEqual([1]);
    expect(store().dirtyPageIds).toEqual([1]);
    expect(isContentUnchangedSince(result)).toBe(true);
  });

  it('sends a name-only update when no page is dirty', async () => {
    await sendArtworkSave(5, 'A');

    expect(api.update.mock.calls[0][0].body).toEqual({ name: 'A' });
    expect(
      findLayerInLayout(
        artworkLayerSet,
        store().layoutItems,
        'board-1',
        'img-1',
        isArtworkImageLayer,
      )?.config,
    ).toMatchObject({
      selectedCollections: [],
    });
  });

  it('sends QR code toggles on the layer personalization field, not in config', async () => {
    const qr = createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 2 });
    const personalize = { enabled: true, link: true, uploadImage: false };
    store().hydrateDocument({
      pages: [
        {
          id: 1,
          name: 'Page 1',
          sortOrder: 0,
          layoutItems: [
            layout({ id: 'board-1', layers: [{ ...qr, qrcode: { ...qr.qrcode, personalize } }] }),
          ],
        },
      ],
    });
    store().markPageDirty(1);

    await sendArtworkSave(5, 'A');

    const body = api.update.mock.calls[0][0].body as UpdateArtworkDto;
    const sent = body.layouts?.[0]?.layers?.find((layer) => layer.type === 'QR_CODE');
    expect(sent?.personalization).toEqual({
      enabled: true,
      settings: { link: true, uploadImage: false },
    });
    expect(Object.keys(sent?.config ?? {}).filter((key) => key.startsWith('personalize'))).toEqual(
      [],
    );
  });

  it('clears the switched-off settings in the create payload', async () => {
    await sendArtworkSave(null, 'New');

    const body = api.create.mock.calls[0][0].body as CreateArtworkDto;
    expect(body.name).toBe('New');
    expect(sentImagePersonalizations(body.layouts)).toHaveLength(1);
    expect(sentImagePersonalizations(body.layouts)[0]).toMatchObject(SENT_DYNAMIC_OFF);
  });
});
