import type { ReactNode } from 'react';
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import styles from '@/styles/system/PillTab.module.css';

export type PillTabSize = 'medium' | 'small';

export interface PillTabItem {
  id: string;
  label: string;
  panel?: ReactNode;
}

export interface PillTabProps {
  items: PillTabItem[];
  size?: PillTabSize;
  defaultSelectedKey?: string;
  selectedKey?: string;
  onSelectionChange?: (key: string) => void;
  className?: string;
}

export default function PillTab({
  items,
  size = 'medium',
  defaultSelectedKey,
  selectedKey,
  onSelectionChange,
  className,
}: PillTabProps) {
  return (
    <Tabs
      defaultSelectedKey={defaultSelectedKey ?? items[0]?.id}
      selectedKey={selectedKey}
      onSelectionChange={(key) => onSelectionChange?.(key as string)}
      className={className}
    >
      <TabList className={styles.tabList} aria-label='Tabs'>
        {items.map((item) => (
          <Tab key={item.id} id={item.id} className={[styles.tab, styles[size]].join(' ')}>
            <span className={styles.label}>{item.label}</span>
          </Tab>
        ))}
      </TabList>

      {items.map((item) => (
        <TabPanel key={item.id} id={item.id}>
          {item.panel}
        </TabPanel>
      ))}
    </Tabs>
  );
}
