import routers from '@/constants/router.constant';
import { mainMenu } from '@/constants/sidebar.constant';

export const isInsidePage = (pathName: string, pattern?: string) => {
  if (!pattern) return false;
  if (pattern === routers.home.router) {
    return pathName === routers.home.router;
  }
  return pathName.startsWith(pattern || '');
};

const OFF_MENU_TITLES: Array<{ label: string; pattern: string }> = [
  { label: 'Pricing', pattern: routers.pricing.pattern },
  { label: 'Design System', pattern: routers.system.pattern },
  { label: 'Setting', pattern: '/settings' },
];

export const getPageTitle = (pathName: string): string => {
  const candidates: Array<{ label: string; pattern: string }> = [...OFF_MENU_TITLES];

  for (const item of mainMenu) {
    if (item.pattern) candidates.push({ label: item.label, pattern: item.pattern });
    for (const child of item.sub ?? []) {
      candidates.push({ label: child.label, pattern: child.pattern });
    }
  }

  const matched = candidates
    .filter((candidate) => isInsidePage(pathName, candidate.pattern))
    .sort((a, b) => b.pattern.length - a.pattern.length);

  return matched[0]?.label ?? '';
};
