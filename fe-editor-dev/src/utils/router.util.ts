import routers from '@/constants/router.constant';
import type { AnyFunction } from '@/interfaces/global.interface';
import type { ArgsRouterFunction, IRouter, RouterNames } from '@/interfaces/router.interface';

export const getRouter = <N extends RouterNames>(name?: N, ...args: ArgsRouterFunction<N>) => {
  if (!name) return '';
  const router = ((routers[name] as unknown as IRouter)?.router as IRouter['router']) ?? '';
  return typeof router === 'function' ? (router as AnyFunction<string>)(...args) : router;
};

export const getPattern = <N extends RouterNames>(name: N) => {
  return (routers[name] as unknown as IRouter as IRouter)?.pattern;
};

export const getRouterPattern = (pattern: string) =>
  new RegExp(`^${pattern.replace(/:[^/]+/g, '[^/]+')}$`);

// Routes that always render fullscreen (editor shells) — the sidebar
// must be hidden from the first frame, including during loading/hydration
// phases when the view component has not mounted yet. Derived from the URL
// instead of imperative store calls so visibility can never desync.
const FULLSCREEN_PAGE_PATTERNS = ['/mockup/editor', '/mockup/editor/:id', '/artwork/editor/:id'];

const fullscreenPageRegexes = FULLSCREEN_PAGE_PATTERNS.map(getRouterPattern);

export function isFullscreenPage(pathname: string | undefined): boolean {
  if (!pathname) return false;
  return fullscreenPageRegexes.some((regex) => regex.test(pathname));
}
