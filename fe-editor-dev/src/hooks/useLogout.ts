'use client';

import { useMutation } from '@tanstack/react-query';
import { CookieNames } from '@/enums/global.enum';
import useCookies from '@/hooks/useCookies.hook';
import { authControllerLogoutMutation } from '@/lib/api/@tanstack/react-query.gen';
import { handleLogout as clientLogout } from '@/utils/common.util';

export interface UseLogoutResult {
  logout: () => void;
  isPending: boolean;
}

export function useLogout(): UseLogoutResult {
  const { getCookie } = useCookies();

  const logoutMutation = useMutation({
    ...authControllerLogoutMutation(),
    onSettled: () => {
      clientLogout();
    },
  });

  const logout = () => {
    const refreshToken = getCookie(CookieNames.REFRESH_TOKEN);
    if (refreshToken) {
      logoutMutation.mutate({ body: { refreshToken } });
    } else {
      clientLogout();
    }
  };

  return { logout, isPending: logoutMutation.isPending };
}
