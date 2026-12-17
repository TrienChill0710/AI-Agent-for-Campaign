'use client';

import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { CookieNames } from '@/enums/global.enum';
import useCookies from '@/hooks/useCookies.hook';
import { useFioraLinkSync } from '@/hooks/useFioraIntegration';
import { authControllerGetMeOptions } from '@/lib/api/@tanstack/react-query.gen';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { useSidebarStore } from '@/stores/sidebarStore';
import { SidebarPC } from './SidebarPC';

interface MainLayoutProps {
  children: ReactNode;
}

export const MainLayout = ({ children }: MainLayoutProps) => {
  const isSidebarVisible = useSidebarStore((s) => s.sidebarVisible);
  const { isOnAssets } = useSidebarCollapsed();
  const { setCookie } = useCookies();
  // The Fiora connect tab / another tab changed the link → every open screen updates (P05 IN-04).
  useFioraLinkSync();

  const { data: shopData } = useQuery({
    ...authControllerGetMeOptions(),
  });

  useEffect(() => {
    if (shopData?.data) {
      setCookie(CookieNames.SHOP_ID, String(shopData.data.shopId), {
        path: '/',
      });
      setCookie(CookieNames.SHOP_DOMAIN, shopData.data.shopDomain, {
        path: '/',
      });
    }
  }, [shopData, setCookie]);
  if (!shopData) {
    return (
      <div className='flex h-screen overflow-hidden'>
        {isSidebarVisible && (
          <div
            className={`${isOnAssets ? 'w-20' : 'w-(--width-sidebar-default)'} shrink-0 h-full bg-(--background-neutral-subtle) animate-pulse`}
          />
        )}
        <div className='grow min-w-0 h-full bg-(--background-neutral-subtle) animate-pulse' />
      </div>
    );
  }

  return (
    <div className='flex h-screen overflow-hidden'>
      {isSidebarVisible && <SidebarPC />}
      <div className='grow min-w-0 h-full'>{children}</div>
    </div>
  );
};
