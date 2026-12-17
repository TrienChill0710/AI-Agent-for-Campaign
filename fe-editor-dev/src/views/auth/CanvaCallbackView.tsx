'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Button from '@/components/system/Button/Button';
import {
  CANVA_OAUTH_MESSAGE_TYPE,
  type CanvaOauthMessage,
  type CanvaOauthStatus,
} from '@/constants/canva.constant';
import { routesConstant } from '@/constants/router.constant';

const CLOSE_DELAY_MS = 300;

export default function CanvaCallbackView() {
  const searchParams = useSearchParams();
  const status: CanvaOauthStatus = searchParams.get('status') === 'success' ? 'success' : 'error';
  const message = searchParams.get('message') ?? searchParams.get('error') ?? undefined;
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const opener = window.opener as Window | null;

    if (!opener || opener.closed) {
      setIsStandalone(true);
      return;
    }

    const payload: CanvaOauthMessage = { type: CANVA_OAUTH_MESSAGE_TYPE, status, message };
    opener.postMessage(payload, '*');

    const timer = window.setTimeout(() => {
      window.close();
      setIsStandalone(true);
    }, CLOSE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [message, status]);

  return (
    <div className='flex min-h-screen items-center justify-center p-6'>
      <div className='flex max-w-md flex-col items-center gap-4 text-center'>
        {isStandalone ? (
          <>
            <h1 className='m-0 t24-semibold text-(--content-neutral-strong)'>
              {status === 'success' ? 'Canva connected' : 'Canva connection failed'}
            </h1>
            <p className='m-0 t14-regular text-(--content-neutral-medium)'>
              {status === 'success'
                ? 'You can close this window and continue importing your designs.'
                : (message ?? 'Please close this window and try connecting again.')}
            </p>
            <Link href={routesConstant.artwork}>
              <Button variant='fill' color='primary' size='medium'>
                Back to artwork
              </Button>
            </Link>
          </>
        ) : (
          <>
            <div
              className='h-9 w-9 animate-spin rounded-full border-4 border-(--background-neutral-medium) border-t-(--background-primary-default)'
              aria-hidden='true'
            />
            <p className='m-0 t14-regular text-(--content-neutral-medium)'>
              Finishing Canva connection...
            </p>
          </>
        )}
      </div>
    </div>
  );
}
