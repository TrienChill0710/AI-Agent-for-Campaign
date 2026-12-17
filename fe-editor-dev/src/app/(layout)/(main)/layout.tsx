'use client';

import { type ReactNode, useState } from 'react';
import TopNavigation from '@/components/layouts/TopNavigation';
import { useSidebarStore } from '@/stores/sidebarStore';

/**
 * Chrome shared by every standard page: sidebar (from the parent layout) plus
 * the top header.
 *
 * Scoped to `(main)` rather than `(layout)` on purpose. The editors sitting
 * next to this group — `artwork/editor`, `mockup/*` — render their own top bar
 * (`ArtworkTopNavigation`), so hoisting this any higher would stack two headers
 * on those routes.
 *
 * The wrapper stays transparent and sets no scrolling of its own: each view
 * below owns its background and its scroll container.
 */
export default function MainSectionLayout({ children }: { readonly children: ReactNode }) {
  const isTopNavigationVisible = useSidebarStore((s) => s.topNavigationVisible);
  const [isScrolled, setIsScrolled] = useState(false);

  return (
    <div className='main-section flex h-full flex-col' data-scrolled={isScrolled}>
      {isTopNavigationVisible && <TopNavigation />}
      <div
        className='min-h-0 grow'
        onScrollCapture={(event) => {
          const target = event.target as HTMLElement;
          if (target.hasAttribute('data-frosted-scroll')) setIsScrolled(target.scrollTop > 0);
        }}
      >
        {children}
      </div>
    </div>
  );
}
