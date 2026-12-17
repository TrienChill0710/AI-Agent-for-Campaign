import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LaunchablePlatformAppResponseDto } from '@/lib/api/types.gen';

const mocks = vi.hoisted(() => ({ launch: vi.fn() }));

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('@/hooks/usePlatformAppLaunch', () => ({
  usePlatformAppLaunch: () => ({ launch: mocks.launch, isLaunching: false }),
}));

const { default: PlatformAppMenuItem } = await import('@/components/sidebar/PlatformAppMenuItem');

const upsell: LaunchablePlatformAppResponseDto = {
  id: 1,
  name: 'Upsell',
  logoUrl: null,
  description: null,
  isFiora: false,
};

afterEach(() => {
  vi.clearAllMocks();
});

describe('PlatformAppMenuItem', () => {
  it('opens a partner app with the generic launch', async () => {
    render(React.createElement(PlatformAppMenuItem, { app: upsell }));

    await userEvent.click(screen.getByText('Upsell'));

    expect(mocks.launch).toHaveBeenCalledTimes(1);
  });
});
