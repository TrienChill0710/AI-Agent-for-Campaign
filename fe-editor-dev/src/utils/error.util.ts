import type { MutableRefObject } from 'react';
import Cookies from 'universal-cookie';
import { CookieNames } from '@/enums/global.enum';
import type { AnyFunctionAsync, Session } from '@/interfaces/global.interface';
import { handleLogout, setAuthorization } from './common.util';
import { fetchRequest } from './fetch.util';

export function isNotFoundError(error: unknown): boolean {
  return (error as { statusCode?: number } | null)?.statusCode === 404;
}

export const handleRefreshToken = async (
  request: Request,
  response: Response,
  queueRef: MutableRefObject<Array<AnyFunctionAsync>>,
  onSetSession: (session: Session | null) => void,
): Promise<Response> => {
  const queue = queueRef.current;

  if (queue.length) {
    return new Promise((resolve, reject) => {
      queue.push(async (accessToken: string | null) => {
        try {
          if (accessToken) {
            setAuthorization(request, accessToken);
            resolve(await fetch(request));
          }

          reject(response);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  const cookie = new Cookies();
  const refreshToken = cookie.get(CookieNames.REFRESH_TOKEN) as string;

  if (!refreshToken) {
    await handleLogout();
    return response;
  }

  try {
    const data = await fetchRequest<{
      data: { accessToken: string; expiresIn: string };
      message: string;
      timestamp: string;
    }>(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`, {
      method: 'POST',
      body: JSON.stringify({
        refreshToken,
      }),
    });

    const accessToken = data?.data?.accessToken;
    cookie.set(CookieNames.SESSION, accessToken, { path: '/' });
    onSetSession({ token: accessToken });
    setAuthorization(request, accessToken);
    for (const fn of queue) {
      fn?.(accessToken);
    }
    const res = await fetch(request);
    return res;
  } catch (error) {
    for (const fn of queue) {
      fn?.(null);
    }
    handleLogout();
    throw error;
  } finally {
    queueRef.current = [];
  }
};
