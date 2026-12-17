import { Campaigns } from '@/lib/api/sdk.gen';
import type {
  CampaignCreatedDto,
  CampaignDetailDto,
  CampaignStatus,
  CreateCampaignDto,
  OptionTemplateOptionInputDto,
  OptionTemplateResponseDto,
  UpdateCampaignDto,
} from '@/lib/api/types.gen';
import { apiErrorCode } from '@/utils/apiError.util';

export const CAMPAIGN_NOT_READY_CODE = 'CAMPAIGN_NOT_READY';

export const isCampaignNotReadyError = (error: unknown) =>
  apiErrorCode(error) === CAMPAIGN_NOT_READY_CODE;

const SCENARIO_SOURCE_ERROR_CODES = new Set([
  'SCENARIO_SOURCE_CHANGED',
  'SCENARIO_SOURCE_CONFLICT',
]);

export const isScenarioSourceError = (error: unknown) =>
  SCENARIO_SOURCE_ERROR_CODES.has(apiErrorCode(error) ?? '');

export async function createCampaign(body: CreateCampaignDto): Promise<CampaignCreatedDto> {
  const { data } = await Campaigns.campaignControllerCreate({ body, throwOnError: true });
  return data.data;
}

export async function updateCampaign(
  campaignId: number,
  body: UpdateCampaignDto,
): Promise<CampaignDetailDto> {
  const { data } = await Campaigns.campaignControllerUpdate({
    path: { campaignId },
    body,
    throwOnError: true,
  });
  return data.data;
}

export async function renameCampaign(campaignId: number, name: string): Promise<void> {
  await updateCampaign(campaignId, { name });
}

export async function duplicateCampaigns(ids: number[]): Promise<number[]> {
  const responses = await Promise.all(
    ids.map((campaignId) =>
      Campaigns.campaignControllerDuplicate({ body: { campaignId }, throwOnError: true }),
    ),
  );
  return responses.map(({ data }) => data.data.id);
}

export async function publishCampaign(campaignId: number): Promise<void> {
  await Campaigns.campaignControllerPublish({ path: { campaignId }, throwOnError: true });
}

export async function unpublishCampaign(campaignId: number): Promise<void> {
  await Campaigns.campaignControllerUnpublish({ path: { campaignId }, throwOnError: true });
}

export const updateCampaignStatus = (campaignId: number, status: CampaignStatus): Promise<void> =>
  status === 'PUBLISHED' ? publishCampaign(campaignId) : unpublishCampaign(campaignId);

export async function deleteCampaigns(ids: number[]): Promise<void> {
  await Campaigns.campaignControllerDelete({ body: { ids }, throwOnError: true });
}

export async function createOptionTemplate(
  name: string,
  option: OptionTemplateOptionInputDto,
): Promise<OptionTemplateResponseDto> {
  const { data } = await Campaigns.campaignControllerCreateOptionTemplate({
    body: { name, option },
    throwOnError: true,
  });
  return data.data;
}

export async function renameOptionTemplate(
  id: number,
  name: string,
): Promise<OptionTemplateResponseDto> {
  const { data } = await Campaigns.campaignControllerRenameOptionTemplate({
    path: { id },
    body: { name },
    throwOnError: true,
  });
  return data.data;
}

export async function deleteOptionTemplate(id: number): Promise<void> {
  await Campaigns.campaignControllerDeleteOptionTemplate({ path: { id }, throwOnError: true });
}
