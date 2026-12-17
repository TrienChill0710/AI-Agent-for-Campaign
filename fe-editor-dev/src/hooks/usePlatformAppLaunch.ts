'use client';

import { useCallback, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { PlatformApps } from '@/lib/api/sdk.gen';
import { getRequestErrorMessage } from '@/utils/artworkImport.util';

/**
 * Opens a partner app (e.g. Upsell) in a new tab, already signed in to the
 * current shop: GET /platform-apps/:id/launch returns a redirect URL with a
 * one-time code (60s TTL) that the partner exchanges server-side.
 */
export function usePlatformAppLaunch(platformAppId: number | null, appName: string) {
  const [isLaunching, setIsLaunching] = useState(false);

  const launch = useCallback(async () => {
    if (!platformAppId || isLaunching) return;

    // Open the tab synchronously inside the click: a window opened after the
    // await below would be treated as an unsolicited popup and blocked.
    const tab = window.open('', '_blank');
    if (!tab) {
      toast.warn('Popup blocked', `Allow popups for this site, then open ${appName} again.`);
      return;
    }
    tab.opener = null;

    setIsLaunching(true);
    try {
      const { data } = await PlatformApps.platformAppLaunchControllerLaunch({
        path: { id: platformAppId },
        throwOnError: true,
      });
      tab.location.href = data.redirectUrl;
    } catch (error) {
      tab.close();
      toast.danger(`Could not open ${appName}`, getRequestErrorMessage(error));
    } finally {
      setIsLaunching(false);
    }
  }, [appName, isLaunching, platformAppId]);

  return { launch, isLaunching };
}
