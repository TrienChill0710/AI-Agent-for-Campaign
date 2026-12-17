'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import BrandLoader from '@/components/common/BrandLoader';
import { CookieNames } from '@/enums/global.enum';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';
import useCookies from '@/hooks/useCookies.hook';
import { authControllerCallbackOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { GeneratedOAuthCallbackResponseDto } from '@/lib/api/types.gen';
import { takeRememberedReturnPath } from '@/utils/redirectBack.util';

export default function CallbackView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setCookie } = useCookies();

  const code = searchParams.get('code');
  const shop = searchParams.get('shop');
  const state = searchParams.get('state');
  const hmac = searchParams.get('hmac') || undefined;
  const timestamp = searchParams.get('timestamp') || undefined;
  const host = searchParams.get('host');

  const { data, error, isError, isSuccess } = useQuery({
    ...authControllerCallbackOptions({
      query: {
        code: code || '',
        shop: shop || '',
        hmac,
        state: state || undefined,
        timestamp,
        host: host || '',
      },
    }),
    enabled: !!code && !!shop,
  });

  const holdLoader = useMinimumLoading(!(isSuccess && data), { fromMount: true });

  // Handle success - save tokens, then go to the billing page if the shop has
  // no active subscription (redirectUrl), otherwise home
  useEffect(() => {
    if (isSuccess && data && !holdLoader) {
      const { accessToken, refreshToken, redirectUrl } = (data as GeneratedOAuthCallbackResponseDto)
        .data;

      setCookie(CookieNames.SESSION, accessToken, { path: '/' });
      setCookie(CookieNames.REFRESH_TOKEN, refreshToken, { path: '/' });

      // Signed in from the partner Authorize screen (spec P05 UC02 step 2–4, AC-04): back to it —
      // a new store's account goes on to Authorize before billing.
      const returnTo = takeRememberedReturnPath();
      if (returnTo) {
        window.location.assign(returnTo);
        return;
      }

      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }
      router.push('/');
    }
  }, [isSuccess, data, holdLoader, router, setCookie]);

  // Validate required parameters
  if (!code || !shop || !state) {
    return (
      <div className='min-h-screen flex items-center justify-center p-4'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-(--content-neutral-strong) mb-2'>
            Authentication Failed
          </h1>
          <p className='text-(--content-neutral-medium) mb-4'>Missing required parameters</p>
          <button
            type='button'
            onClick={() => router.push('/login')}
            className='px-6 py-2 bg-(--background-primary-default) text-white rounded-lg hover:bg-(--background-primary-hover) transition-colors'
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }
  if (isError) {
    return (
      <div className='min-h-screen flex items-center justify-center p-4'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-(--content-neutral-strong) mb-2'>
            Authentication Failed
          </h1>
          <p className='text-(--content-neutral-medium) mb-4'>
            {error instanceof Error ? error.message : 'Authentication failed'}
          </p>
          <button
            type='button'
            onClick={() => router.push('/login')}
            className='px-6 py-2 bg-(--background-primary-default) text-white rounded-lg hover:bg-(--background-primary-hover) transition-colors'
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return <BrandLoader label='Authenticating with Shopify' />;
}
