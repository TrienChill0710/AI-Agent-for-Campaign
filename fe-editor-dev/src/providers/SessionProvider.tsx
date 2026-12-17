'use client';

// import { client } from "@/lib/api/client.gen";
import { useCallback, useEffect, useRef } from 'react';
import { useSessionStore } from '@/stores/sessionStore';
import { CookieNames } from '@/enums/global.enum';
import useCookies from '@/hooks/useCookies.hook';
import type {
  AnyFunctionAsync,
  OnInterceptorsRequest,
  OnInterceptorsResponse,
} from '@/interfaces/global.interface';
import { client } from '@/lib/api/client.gen';
import { handleRefreshToken } from '@/utils/error.util';

export interface SessionProviderProps {
  children: React.ReactNode;
}

export default function SessionProvider({
  children,
}: React.PropsWithChildren<SessionProviderProps>) {
  const queueRef = useRef<Array<AnyFunctionAsync>>([]);

  const { getCookie } = useCookies();
  const onSetSession = useSessionStore((s) => s.setSession);

  const onInterceptorsRequest = useCallback<OnInterceptorsRequest>(
    async (request) => {
      const token = getCookie(CookieNames.SESSION) as string;
      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`);
      }

      return request;
    },
    [getCookie],
  );
  const onInterceptorsResponse = useCallback<OnInterceptorsResponse>(
    async (response, request) => {
      const status = response.status;

      // Skip refresh token logic for auth endpoints
      const isAuthEndpoint =
        request.url.includes('/api/auth/login') || request.url.includes('/api/auth/refresh');

      switch (status) {
        case 401:
          if (isAuthEndpoint) return response;
          return await handleRefreshToken(request, response, queueRef, onSetSession);
        default:
          return response;
      }
    },
    [onSetSession],
  );

  useEffect(() => {
    const queue = queueRef.current;

    // Use Interceptors
    client.interceptors.request.use(onInterceptorsRequest);
    client.interceptors.response.use(onInterceptorsResponse);
    return () => {
      // Clean Promise
      queue?.forEach((fn) => {
        fn?.();
      });

      // Eject Interceptors
      client.interceptors.request.eject(onInterceptorsRequest);
      client.interceptors.response.eject(onInterceptorsResponse);
    };
  }, [onInterceptorsRequest, onInterceptorsResponse]);

  return children;
}
