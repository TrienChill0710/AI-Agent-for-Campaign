'use client';

import { Link2 } from 'lucide-react';
import Link from 'next/link';
import IntegrationSettings from '@/components/settings/integration/IntegrationSettings';
import routers from '@/constants/router.constant';

/**
 * Setting (Figma 1:951): settings sub-menu on the left (only Integration for now) + content.
 * The "Setting" page title lives in the app shell's top navigation.
 */
export default function SettingsIntegrationView() {
  return (
    <main className='flex h-full min-h-0 gap-2 bg-(--background-common-canvas) px-5 pb-4'>
      <nav
        aria-label='Settings'
        className='w-37.5 shrink-0 rounded-2xl bg-(--background-common-surface) px-2 py-4'
      >
        <Link
          href={routers.settingsIntegration.router}
          aria-current='page'
          className='t12-medium flex items-center gap-2 rounded-xl bg-(--background-neutral-light) px-2 py-3 text-(--content-neutral-strong)'
        >
          <Link2 size={16} aria-hidden='true' />
          Integration
        </Link>
      </nav>
      <section className='min-w-0 flex-1 overflow-y-auto rounded-2xl bg-(--background-common-surface) p-5'>
        <IntegrationSettings />
      </section>
    </main>
  );
}
