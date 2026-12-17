'use client';

import { CirclePlus, Layers2, type LucideIcon } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import type { OptionSetsTab } from './useOptionSetsState';

const RAIL_ITEMS: Array<{ id: OptionSetsTab; label: string; Icon: LucideIcon }> = [
  { id: 'options', label: 'Option', Icon: Layers2 },
  { id: 'add', label: 'Add', Icon: CirclePlus },
];

interface EditorRailProps {
  activeTab: OptionSetsTab;
  onTabChange: (tab: OptionSetsTab) => void;
}

export default function EditorRail({ activeTab, onTabChange }: EditorRailProps) {
  return (
    <div className='flex h-full w-16 shrink-0 flex-col items-center gap-4 border-r border-(--border-neutral-light) bg-(--background-common-surface) px-3 py-4'>
      {RAIL_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        const colorClass = isActive
          ? 'text-(--content-primary-default)'
          : 'text-(--content-neutral-medium)';
        return (
          <RACButton
            key={id}
            className='flex cursor-pointer flex-col items-center justify-center gap-1'
            onPress={() => onTabChange(id)}
          >
            <span
              className={`flex items-center justify-center rounded-xl p-2.5 ${colorClass} ${
                isActive ? 'bg-(--background-primary-subtle)' : ''
              }`}
            >
              <Icon size={20} aria-hidden='true' />
            </span>
            <span className={`w-full text-center font-medium t-legacy-10 ${colorClass}`}>
              {label}
            </span>
          </RACButton>
        );
      })}
    </div>
  );
}
