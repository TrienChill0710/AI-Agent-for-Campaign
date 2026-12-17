'use client';

import { motion } from 'motion/react';
import { type ReactNode, useId } from 'react';
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import styles from '@/styles/system/SegmentedTab.module.css';

export type SegmentedTabSize = 'medium' | 'small';

export interface SegmentedTabItem {
  id: string;
  label: string;
  panel?: ReactNode;
}

export interface SegmentedTabProps {
  items: SegmentedTabItem[];
  size?: SegmentedTabSize;
  fullWidth?: boolean;
  defaultSelectedKey?: string;
  selectedKey?: string;
  onSelectionChange?: (key: string) => void;
  className?: string;
  /**
   * Accessible name for the tab list. Defaults to `Tabs`, so existing call
   * sites are unchanged; pass a specific name when a page has several.
   */
  'aria-label'?: string;
}

export default function SegmentedTab({
  items,
  size = 'medium',
  fullWidth = false,
  defaultSelectedKey,
  selectedKey,
  onSelectionChange,
  className,
  'aria-label': ariaLabel = 'Tabs',
}: SegmentedTabProps) {
  const layoutId = useId();

  return (
    <Tabs
      defaultSelectedKey={defaultSelectedKey ?? items[0]?.id}
      selectedKey={selectedKey}
      onSelectionChange={(key) => onSelectionChange?.(key as string)}
      className={className}
    >
      <TabList
        className={[styles.tabList, fullWidth ? styles.fullWidth : ''].filter(Boolean).join(' ')}
        aria-label={ariaLabel}
      >
        {items.map((item) => (
          <Tab
            key={item.id}
            id={item.id}
            className={[styles.tab, styles[size], fullWidth ? styles.tabFill : '']
              .filter(Boolean)
              .join(' ')}
          >
            {({ isSelected }: { isSelected: boolean }) => (
              <>
                {isSelected && (
                  <motion.span
                    layoutId={`segmented-pill-${layoutId}`}
                    className={styles.pill}
                    transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                  />
                )}
                <span className={styles.label}>{item.label}</span>
              </>
            )}
          </Tab>
        ))}
      </TabList>

      {items.map((item) =>
        item.panel ? (
          <TabPanel key={item.id} id={item.id}>
            {item.panel}
          </TabPanel>
        ) : null,
      )}
    </Tabs>
  );
}
