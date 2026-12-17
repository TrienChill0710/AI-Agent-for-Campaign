import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { storefrontSettingsQueryKey } from '@/hooks/useStorefrontSettings';
import { storefrontSettingsToApi } from '@/lib/storefront-settings/storefront-settings-mapper.util';
import type { ColorValueDto, StorefrontSettingsDataDto } from '@/lib/api/types.gen';
import type { StorefrontSettingsPageData } from '@/types/storefront-settings-api.types';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';

/**
 * The view loads its settings over the network, so every test needs the service
 * stubbed and a `QueryClientProvider` around it.
 *
 * `vi.mock` is hoisted above imports, so the spies are declared with
 * `vi.hoisted` and the module is imported dynamically below — the same shape
 * `BillingCallbackView.test.tsx` uses.
 */
const mocks = vi.hoisted(() => ({
  fetchStorefrontSettings: vi.fn(),
  updateStorefrontSettings: vi.fn(),
  resetStorefrontSettings: vi.fn(),
}));

vi.mock('@/lib/services/storefront-settings.service', () => mocks);

/* Re-exported off the hoisted object rather than as hoisted bindings of their
   own — Vitest cannot export a `vi.hoisted` binding directly. */
export const fetchStorefrontSettings = mocks.fetchStorefrontSettings;
export const updateStorefrontSettings = mocks.updateStorefrontSettings;
export const resetStorefrontSettings = mocks.resetStorefrontSettings;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const { default: StorefrontSettingsView } = await import('../StorefrontSettingsView');

/** The three behaviors on the sidebar menu (Figma `190:233693`). */
export type MenuScreen = 'Preview image & interaction' | 'Option styles' | 'CTA buttons';

const color = (hex: string): ColorValueDto => ({ hex, opacity: 100 });

/** `globalStyles` as the server stores it: the editor neither reads nor sends it. */
const GLOBAL_STYLES: StorefrontSettingsDataDto['globalStyles'] = {
  typography: { fontFamily: 'Inter', textSize: 14 },
  layout: { cornerRadius: { type: 'rounded' }, spacing: 16 },
  colors: {
    primary: color('#000000'),
    background: color('#FFFFFF'),
    secondaryBackground: color('#F4F4F5'),
    text: color('#18181B'),
    secondaryText: color('#71717A'),
    border: color('#E4E4E7'),
  },
};

/** The full stored `settings` object for `settings`, as `GET` returns it. */
export function wireSettings(
  settings: StorefrontSettings = DEFAULT_STOREFRONT_SETTINGS,
): StorefrontSettingsDataDto {
  return { globalStyles: GLOBAL_STYLES, ...storefrontSettingsToApi(settings) };
}

/**
 * A server record carrying exactly the editor's defaults, so tests that predate
 * the API see the same starting state they always did.
 */
export function defaultPageData(
  overrides: Partial<StorefrontSettingsPageData> = {},
): StorefrontSettingsPageData {
  return {
    page: 'product',
    settings: wireSettings(),
    version: 0,
    isDefault: true,
    updatedAt: null,
    ...overrides,
  };
}

/**
 * Renders the view and returns a `userEvent` bound to it.
 *
 * Awaits the first paint of the loaded shell, so callers can query settings
 * controls immediately rather than each test waiting out the loading state.
 */
export interface RenderViewOptions {
  /**
   * Wait for the loaded shell before returning. Set `false` when the test is
   * asserting on the loading or error state, which never reaches that shell.
   */
  waitForLoaded?: boolean;
}

export async function renderView({ waitForLoaded = true }: RenderViewOptions = {}) {
  /* A test that wants a different record, or a loading/error state, sets its own
     mock before calling this; only the untouched default is pre-seeded. */
  const isDefaultMock = fetchStorefrontSettings.getMockImplementation() === undefined;
  const pageData = defaultPageData();
  if (isDefaultMock) fetchStorefrontSettings.mockResolvedValue(pageData);

  const user = userEvent.setup();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  /* Pre-seeded so the view renders its loaded state on the first paint. These
     tests each drive a long click sequence and already sat near the 5s default
     timeout; making every one of them wait out a query round-trip first pushed
     the slowest over it. */
  if (isDefaultMock) {
    queryClient.setQueryData(storefrontSettingsQueryKey('product'), pageData);
  }

  render(
    <QueryClientProvider client={queryClient}>
      <StorefrontSettingsView />
    </QueryClientProvider>,
  );

  if (waitForLoaded) {
    /* `findAll`: the off-screen drill-in pane also carries a back button with
       this name (it is `inert`, which jsdom does not drop from the a11y tree). */
    await screen.findAllByRole('button', { name: /Preview image & interaction/ });
  }

  return { user, queryClient };
}

/**
 * Renders the view and drills into one behavior's screen.
 *
 * The sidebar is a menu, so no setting is reachable until a row is opened —
 * every settings assertion has to go through here.
 */
export async function renderScreen(screen: MenuScreen) {
  const { user } = await renderView();
  await openScreen(user, screen);
  return { user };
}

/** Clicks a menu row, revealing that behavior's settings. */
export async function openScreen(
  user: ReturnType<typeof userEvent.setup>,
  name: MenuScreen,
): Promise<void> {
  /* The menu row comes first in the DOM; the inert detail pane's back button
     shares the name (see `renderView`). */
  const [menuRow] = screen.getAllByRole('button', { name: new RegExp(escapeRegExp(name)) });
  await user.click(menuRow);
}

/** Returns to the menu from a drill-in screen. */
export async function goBack(
  user: ReturnType<typeof userEvent.setup>,
  from: MenuScreen,
): Promise<void> {
  /* Exact name: the menu row's name also carries its description, so only the
     screen header's back button matches. */
  await user.click(screen.getByRole('button', { name: from }));
}

/** A labelled toggle switch, addressed by its visible label. */
export function getToggle(name: string) {
  return screen.getByRole('switch', { name });
}

/** `&` and `(` in screen names are regex metacharacters — quote them. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
