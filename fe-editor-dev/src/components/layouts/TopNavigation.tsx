'use client';

import { Bell, Crown, LogOut, Moon, Sun } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { Button as RACButton } from 'react-aria-components';
import Button from '@/components/system/Button/Button';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';
import Text from '@/components/system/Text/Text';
import routers from '@/constants/router.constant';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useLogout } from '@/hooks/useLogout';
import { usePlanUsage } from '@/hooks/usePlanUsage';
import { useTheme } from '@/hooks/useTheme';
import { getPageTitle, isInsidePage } from '@/utils/sidebar.utils';

/** Shared by the bell and the theme toggle so the pair sits on one rhythm. */
const NAV_ICON_BUTTON =
  'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-primary-default)';

interface TopNavigationProps {
  title?: string;
  showFreePlanLabel?: boolean;
  onUpgrade?: () => void;
  onNotifications?: () => void;
}

export default function TopNavigation({
  title,
  showFreePlanLabel,
  onUpgrade,
  onNotifications,
}: TopNavigationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { initials, shopName, isLoading } = useCurrentUser();
  const { shouldPromptUpgrade } = usePlanUsage();
  const { theme, toggleTheme } = useTheme();
  const { logout, isPending: isLoggingOut } = useLogout();

  const isDark = theme === 'dark';
  const heading = title ?? getPageTitle(pathname ?? '');
  const showFree = showFreePlanLabel ?? isInsidePage(pathname ?? '', routers.pricing.pattern);

  const isOnSurface = [
    routers.home,
    routers.artwork,
    routers.campaign,
    routers.mockup,
    routers.listOrder,
    routers.pricing,
    routers.system,
  ].some((route) => isInsidePage(pathname ?? '', route.pattern));

  const handleUpgrade = () => {
    if (onUpgrade) {
      onUpgrade();
      return;
    }
    router.push(routers.pricing.router);
  };

  return (
    <header
      className={`flex h-21 shrink-0 items-center justify-between gap-4 px-6 ${
        isOnSurface ? 'bg-(--background-common-surface)' : 'bg-(--background-common-canvas)'
      }`}
    >
      <div className='flex min-w-0 items-center gap-3'>
        {heading && (
          <Text
            as='h1'
            size='20'
            weight='semibold'
            className='truncate tracking-(--tracking-display-tight)'
          >
            {heading}
          </Text>
        )}
      </div>

      <div className='flex shrink-0 items-center gap-4'>
        {showFree && !shouldPromptUpgrade && (
          <Text size='14' color='muted'>
            Free
          </Text>
        )}

        <Button
          variant='outline'
          color='neutral'
          size='small'
          icon='left'
          iconElement={<Crown size={16} />}
          onPress={handleUpgrade}
        >
          Upgrade
        </Button>

        <button
          type='button'
          onClick={onNotifications}
          aria-label='Notifications'
          className={NAV_ICON_BUTTON}
        >
          <Bell size={20} />
        </button>

        <button
          type='button'
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className={NAV_ICON_BUTTON}
        >
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <MenuTrigger>
          <RACButton
            aria-label={shopName ? `Account: ${shopName}` : 'Account'}
            className='avatar-gradient size-9 shrink-0 cursor-pointer overflow-hidden rounded-full text-(--content-others-inverse)'
          >
            <span
              className='flex size-full items-center justify-center text-[13.5px]/[18px] font-bold' // design-allow-arbitrary: chu viet tat 13.5/18 theo Figma, ngoai thang t-scale
            >
              {isLoading ? '' : initials}
            </span>
          </RACButton>

          <Menu placement='bottom end' aria-label='Account'>
            <MenuItem
              variant='danger'
              startContent={<LogOut size={16} />}
              isDisabled={isLoggingOut}
              onAction={logout}
            >
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </div>
    </header>
  );
}
