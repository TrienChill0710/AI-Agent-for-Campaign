import { ArtWork } from '@/lib/api/sdk.gen';

const SHARED_LAYER_ONBOARDING_FEATURE = 'layout';

export async function fetchSharedLayerOnboardingSeen(): Promise<boolean> {
  const { data } = await ArtWork.artworkControllerGetOnboarding({
    path: { feature: SHARED_LAYER_ONBOARDING_FEATURE },
    throwOnError: true,
  });
  return data.data.seen;
}

export async function markSharedLayerOnboardingSeen(): Promise<void> {
  await ArtWork.artworkControllerMarkOnboardingSeen({
    path: { feature: SHARED_LAYER_ONBOARDING_FEATURE },
    throwOnError: true,
  });
}
