'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import routers from '@/constants/router.constant';
import { publishFioraLinkChange } from '@/utils/fiora-link-channel.util';

/**
 * Where be-editor sends the connect tab when the Fiora flow ends (`?status=success` or
 * `?status=error&error=...`), spec P05 UC01 step 5:
 * - success → tells the open MakeIt tabs (link channel), so Setting switches to Connected with no
 *   reload, then closes; no MakeIt tab answered (it was closed) → goes to Setting itself;
 * - cancelled or failed → closes with no message (UC01.2); Setting stays Not connected.
 */
export default function FioraCallbackView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const status = searchParams.get('status') === 'success' ? 'success' : 'error';

  useEffect(() => {
    let active = true;
    const settingsUrl = routers.settingsIntegration.router;

    void (async () => {
      const otherTabOpen = status === 'success' ? await publishFioraLinkChange() : true;
      if (!active) return;
      if (otherTabOpen) window.close();
      // Still here: the tab could not close itself, or no MakeIt tab is left to show the result.
      if (!window.closed) router.replace(settingsUrl);
    })();

    return () => {
      active = false;
    };
  }, [router, status]);

  return (
    <div className='flex min-h-screen items-center justify-center p-6'>
      <div className='flex max-w-md flex-col items-center gap-4 text-center'>
        <div
          role='status'
          aria-label='Connecting Fiora'
          className='h-9 w-9 animate-spin rounded-full border-4 border-(--background-neutral-medium) border-t-(--background-primary-default)'
        />
      </div>
    </div>
  );
}
