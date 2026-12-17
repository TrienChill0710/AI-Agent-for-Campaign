import type { ComponentType } from 'react';

export interface IconProps {
  size?: number | string;
  className?: string;
}

export interface SidebarChildItemInterface {
  label: string;
  icon?: ComponentType<IconProps>;
  href: string;
  pattern: string;
}

export interface SidebarItemInterface {
  label: string;
  icon: ComponentType<IconProps>;
  href: string;
  pattern?: string;
  sub?: Array<SidebarChildItemInterface>;
}

export interface SidebarUtilityItemInterface {
  label: string;
  icon: ComponentType<IconProps>;
  href: string;
}
