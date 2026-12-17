'use client';

import { type ReactNode, useState } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import { previewHoverHandlers } from '@/lib/storefront-settings/preview-hover-handlers';
import styles from '@/styles/storefront-settings/cart-settings-sidebar.module.css';

export interface CartSettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
  /** Raised while the section is hovered or focused — outlines the preview
   *  element it governs. */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * One collapsible Cart Page section: caret header, muted description, body
 * (Figma `608:74938` / `608:74954` / `608:74960`).
 *
 * The description sits with the header rather than in the body — the design
 * keeps it visible as the section's subtitle while the body collapses.
 */
export default function CartSettingsSection({
  title,
  description,
  children,
  onHoverChange,
}: CartSettingsSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section className={styles.section} {...previewHoverHandlers(onHoverChange)}>
      <div className={styles.sectionIntro}>
        <CollapsibleSectionHeader
          title={title}
          isExpanded={isExpanded}
          onToggleExpanded={() => setIsExpanded((prev) => !prev)}
        />
        <p className={styles.sectionDescription}>{description}</p>
      </div>

      <CollapsibleSectionBody isExpanded={isExpanded}>
        <div className={styles.sectionBody}>{children}</div>
      </CollapsibleSectionBody>
    </section>
  );
}
