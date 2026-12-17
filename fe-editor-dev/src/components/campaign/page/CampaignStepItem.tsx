'use client';

import { ChevronDown, CircleCheck } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button as RACButton } from 'react-aria-components';
import styles from '../Campaign.module.css';

export type StepStatus = 'done' | 'active' | 'pending';

interface CampaignStepItemProps {
  status: StepStatus;
  label: string;
  title: string;
  activeIcon: ReactNode;
  collapsible?: boolean;
  children?: ReactNode;
}

export default function CampaignStepItem({
  status,
  label,
  title,
  activeIcon,
  collapsible,
  children,
}: CampaignStepItemProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const iconClass =
    status === 'done'
      ? 'text-(--content-success-default)'
      : status === 'active'
        ? 'border border-(--border-primary-default) text-(--content-primary-default)'
        : 'border border-(--border-neutral-light) text-(--content-neutral-medium)';

  return (
    <div className={`${styles.pageStep} relative flex w-full items-start gap-4`}>
      <div
        className={`relative z-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--background-common-inverse) ${iconClass}`}
      >
        {status === 'done' ? <CircleCheck size={28} aria-hidden='true' /> : activeIcon}
      </div>
      <div className='flex min-w-0 flex-1 flex-col gap-4'>
        <div className='flex items-center gap-4'>
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <span className='t12-medium text-(--content-neutral-medium)'>{label}</span>
            <span className='t14-semibold text-(--content-neutral-strong)'>{title}</span>
          </div>
          {collapsible && status === 'done' && (
            <RACButton
              className={`flex cursor-pointer items-center justify-center rounded-lg border-none bg-transparent p-1 text-(--content-neutral-strong) hover:bg-black/4 ${
                isCollapsed ? '' : 'rotate-180'
              }`}
              aria-label={isCollapsed ? 'Expand step' : 'Collapse step'}
              onPress={() => setIsCollapsed((prev) => !prev)}
            >
              <ChevronDown size={16} aria-hidden='true' />
            </RACButton>
          )}
        </div>
        {!isCollapsed && children}
      </div>
    </div>
  );
}
