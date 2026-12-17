'use client';

import { motion } from 'motion/react';
import { createContext, type ReactNode, useContext, useId } from 'react';
import type {
  TabsProps as RACTabsProps,
  TabListProps,
  TabPanelProps,
  TabProps,
} from 'react-aria-components';
import { Tabs as RACTabs, Tab, TabList, TabPanel } from 'react-aria-components';
import styles from '@/styles/system/Tabs.module.css';

// ── Context for layoutId ───────────────────────────────────────────────
const TabsIdContext = createContext<string>('');

// ── Types ──────────────────────────────────────────────────────────────
export interface TabsProps extends Omit<RACTabsProps, 'className'> {
  className?: string;
  children: ReactNode;
}

export interface MITabListProps<T extends object> extends Omit<TabListProps<T>, 'className'> {
  className?: string;
}

export interface MITabProps extends Omit<TabProps, 'className' | 'children'> {
  className?: string;
  children?: ReactNode;
}

export interface MITabPanelProps extends Omit<TabPanelProps, 'className'> {
  className?: string;
}

// ── Tabs (root) ────────────────────────────────────────────────────────
export default function Tabs({ className, children, ...props }: TabsProps) {
  const layoutId = useId();
  return (
    <TabsIdContext.Provider value={layoutId}>
      <RACTabs
        {...props}
        className={[styles.root, styles.primary, className].filter(Boolean).join(' ')}
      >
        {children}
      </RACTabs>
    </TabsIdContext.Provider>
  );
}

// ── TabList ────────────────────────────────────────────────────────────
export function MITabList<T extends object>({ className, ...props }: MITabListProps<T>) {
  return <TabList {...props} className={[styles.list, className].filter(Boolean).join(' ')} />;
}

// ── Tab ────────────────────────────────────────────────────────────────
export function MITab({ className, children, ...props }: MITabProps) {
  const layoutId = useContext(TabsIdContext);
  return (
    <Tab {...props} className={[styles.tab, className].filter(Boolean).join(' ')}>
      {({ isSelected }: { isSelected: boolean }) => (
        <>
          {isSelected && (
            <motion.span
              layoutId={`tab-pill-${layoutId}`}
              className={styles.pill}
              transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
            />
          )}
          <span className={styles.tabLabel}>{children}</span>
        </>
      )}
    </Tab>
  );
}

// ── TabPanel ───────────────────────────────────────────────────────────
export function MITabPanel({ className, ...props }: MITabPanelProps) {
  return <TabPanel {...props} className={[styles.panel, className].filter(Boolean).join(' ')} />;
}
