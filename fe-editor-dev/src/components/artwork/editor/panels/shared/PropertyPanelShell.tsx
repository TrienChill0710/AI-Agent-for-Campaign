'use client';

import styles from './PropertyPanelShell.module.css';

import { X } from 'lucide-react';
import type React from 'react';
import Divider from '@/components/common/Divider';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import { TABS } from '@/constants/artwork.constants';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { TabId } from '@/types/artwork.types';

const PANEL_ASIDE_LAYOUT_CLASS =
  'editor-side-panel-height absolute right-4 top-20 z-20 flex flex-col overflow-hidden rounded-2xl bg-(--background-common-surface)';

export const PANEL_ASIDE_BASE_CLASS = `${PANEL_ASIDE_LAYOUT_CLASS} border border-(--border-neutral-light)`;

const PANEL_ASIDE_INSET_CLASS = `${PANEL_ASIDE_LAYOUT_CLASS} outline outline-(--border-neutral-light) -outline-offset-1`;

export const PROPERTY_PANEL_ASIDE_CLASS = `${PANEL_ASIDE_BASE_CLASS} panel-width-273`;

interface PropertyPanelShellProps {
  title: string;
  ariaLabel: string;
  isMulti?: boolean;
  /** Ẩn dải tabs Design/Personalize — dùng cho mask panel (Figma "top-tab": false). */
  hideTabs?: boolean;
  /** Strokes inside the box as the design draws them: borders take no width or height. */
  insetBorder?: boolean;
  onClose?: () => void;
  widthClassName?: string;
  designTab: React.ReactNode;
  multiDesignTab?: React.ReactNode;
  personalizeTab: React.ReactNode;
}

export default function PropertyPanelShell({
  title,
  ariaLabel,
  isMulti = false,
  hideTabs = false,
  insetBorder = false,
  onClose,
  widthClassName = 'panel-width-273',
  designTab,
  multiDesignTab,
  personalizeTab,
}: PropertyPanelShellProps): React.ReactElement {
  const selectedTab = useArtworkEditorStore((s) => s.propertyPanelActiveTab) ?? 'design';
  const setPropertyPanelActiveTab = useArtworkEditorStore((s) => s.setPropertyPanelActiveTab);

  return (
    <aside
      className={`${insetBorder ? PANEL_ASIDE_INSET_CLASS : PANEL_ASIDE_BASE_CLASS} ${widthClassName}`}
      data-panel
      aria-label={ariaLabel}
    >
      <div className='flex items-center justify-between px-4 pb-4 pt-5'>
        <p className='t12-semibold text-(--content-neutral-medium)'>{title}</p>
        {onClose ? (
          <button
            type='button'
            aria-label={`Close ${title}`}
            onClick={onClose}
            className='flex size-6 cursor-pointer items-center justify-center rounded p-1 transition-colors hover:bg-(--background-neutral-subtle)'
          >
            <X size={16} className='text-(--content-neutral-medium)' />
          </button>
        ) : null}
      </div>

      {!isMulti && !hideTabs && (
        <>
          <div className={`px-4 ${insetBorder ? styles.insetTabs : ''}`}>
            <SegmentedTab
              fullWidth
              items={TABS}
              size='small'
              selectedKey={selectedTab}
              onSelectionChange={(key) => setPropertyPanelActiveTab(key as TabId)}
            />
          </div>
          <Divider className={insetBorder ? 'mt-4.75 mb-5' : 'my-5'} />
        </>
      )}

      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4'>
        {isMulti ? multiDesignTab : selectedTab === 'design' ? designTab : personalizeTab}
      </div>
    </aside>
  );
}
