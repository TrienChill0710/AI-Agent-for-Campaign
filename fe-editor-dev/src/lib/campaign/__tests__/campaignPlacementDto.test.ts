import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';
import { describe, expect, it } from 'vitest';
import type { CampaignPlacementDto, CampaignPlacementResponseDto } from '@/lib/api/types.gen';
import {
  CAMPAIGN_CANVAS_AREA_KEY,
  fromCampaignPlacementDto,
  toCampaignPlacementDto,
} from '../campaignPlacementDto';

const transform: CampaignArtworkTransform = {
  x: 10.4,
  y: 20.6,
  width: 300.5,
  height: 199.49,
  rotation: 0,
  scaleX: -1,
  scaleY: 1,
};

const PAGE_ID = 3;

/** The placement as the server returns it after `sent` was saved. */
const asResponse = (
  sent: CampaignPlacementDto,
  overrides: Partial<CampaignPlacementResponseDto> = {},
): CampaignPlacementResponseDto => ({
  id: 1,
  pageId: sent.pageId,
  areaKey: sent.areaKey ?? 'front',
  printAreaId: sent.printAreaId,
  x: sent.x,
  y: sent.y,
  width: sent.width,
  height: sent.height,
  rotation: sent.rotation ?? 0,
  lockAspectRatio: sent.lockAspectRatio ?? true,
  flipHorizontal: sent.flipHorizontal ?? false,
  flipVertical: sent.flipVertical ?? false,
  ...overrides,
});

describe('toCampaignPlacementDto', () => {
  it('rounds the box to whole pixels and sends the flips', () => {
    const dto = toCampaignPlacementDto(
      { mockupId: '136', printAreaId: '11' },
      PAGE_ID,
      transform,
      true,
    );

    expect(dto).toEqual({
      pageId: PAGE_ID,
      printAreaId: 11,
      x: 10,
      y: 21,
      width: 301, // Math.round(300.5)
      height: 199,
      rotation: 0,
      lockAspectRatio: true,
      flipHorizontal: true,
      flipVertical: false,
    });
  });

  it('places artwork on the mockup canvas when there is no print area', () => {
    const dto = toCampaignPlacementDto(
      { mockupId: '136', printAreaId: null },
      PAGE_ID,
      transform,
      false,
    );

    expect(dto).toMatchObject({ printAreaId: null, areaKey: CAMPAIGN_CANVAS_AREA_KEY });
  });
});

describe('fromCampaignPlacementDto', () => {
  it('reads back the transform that was sent', () => {
    const sent = toCampaignPlacementDto(
      { mockupId: '136', printAreaId: '11' },
      PAGE_ID,
      transform,
      true,
    );
    const read = fromCampaignPlacementDto('136', asResponse(sent));
    const sentAgain = toCampaignPlacementDto(
      { mockupId: '136', printAreaId: '11' },
      PAGE_ID,
      read.transform,
      true,
    );

    expect(read.transform).toEqual({
      x: 10,
      y: 21,
      width: 301,
      height: 199,
      rotation: 0,
      scaleX: -1,
      scaleY: 1,
    });
    expect(sentAgain).toEqual(sent);
  });

  it('keys a canvas placement apart from a print area placement', () => {
    const base = toCampaignPlacementDto(
      { mockupId: '136', printAreaId: '11' },
      PAGE_ID,
      transform,
      true,
    );
    const onArea = fromCampaignPlacementDto('136', asResponse(base));
    const onCanvas = fromCampaignPlacementDto(
      '136',
      asResponse(base, { id: 2, areaKey: CAMPAIGN_CANVAS_AREA_KEY, printAreaId: null }),
    );

    expect(onArea.slotKey).not.toBe(onCanvas.slotKey);
  });
});
