import {
  BadgeHelp,
  CreditCard,
  FolderClosed,
  Home,
  List,
  Puzzle,
  Settings,
  Sparkles,
  SquareLibrary,
  Star,
  Store,
} from 'lucide-react';
import routers from '@/constants/router.constant';
import type {
  SidebarItemInterface,
  SidebarUtilityItemInterface,
} from '@/interfaces/sidebar.interface';

export const mainMenu: Array<SidebarItemInterface> = [
  {
    label: 'Home',
    icon: Home,
    href: routers.home.router,
    pattern: routers.home.pattern,
  },
  {
    label: 'Creative hub',
    icon: Sparkles,
    href: '#',
    pattern: undefined,
  },
  {
    label: 'Campaign',
    icon: FolderClosed,
    href: routers.campaign.router,
    pattern: undefined,
    sub: [
      {
        label: 'Artwork',
        href: routers.artwork.router,
        pattern: routers.artwork.pattern,
      },
      {
        label: 'Mockup',
        href: routers.mockup.router,
        pattern: routers.mockup.pattern,
      },
      {
        label: 'Campaign',
        href: routers.campaign.router,
        pattern: routers.campaign.pattern,
      },
    ],
  },
  {
    label: 'Assets',
    icon: SquareLibrary,
    href: routers.assets.router,
    pattern: routers.assets.pattern,
  },
  {
    label: 'Orders',
    icon: List,
    href: routers.listOrder.router,
    pattern: routers.listOrder.pattern,
  },
  {
    label: 'Store settings',
    icon: Store,
    href: routers.storefrontSettings.router,
    pattern: routers.storefrontSettings.pattern,
  },
  {
    label: 'Plugins',
    icon: Puzzle,
    href: routers.plugins.router,
    pattern: routers.plugins.pattern,
  },
];

export const utilityMenu: Array<SidebarUtilityItemInterface> = [
  { label: 'Billing', icon: CreditCard, href: routers.pricing.router },
  { label: 'Settings', icon: Settings, href: routers.settingsIntegration.router },
  { label: 'Feedback', icon: Star, href: '#' },
  { label: 'Help', icon: BadgeHelp, href: '#' },
];

export const SIDEBAR_SUB_ROW_HEIGHT = 40;
export const SIDEBAR_FOOTER_ITEM_SIZE = 36;
export const SIDEBAR_FOOTER_ITEM_PITCH = 44;
