'use client';

import { X } from 'lucide-react';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import ConditionEditor from './detail/condition/ConditionEditor';
import type { OptionActions } from './optionActions';
import PanelIconButton from './PanelIconButton';

interface ConditionSetupPanelProps {
  targets: CampaignOption[];
  options: CampaignOption[];
  actions: OptionActions;
  pageIdOf?: (option: CampaignOption) => number | null;
  onClose: () => void;
}

export default function ConditionSetupPanel({
  targets,
  options,
  actions,
  pageIdOf,
  onClose,
}: ConditionSetupPanelProps) {
  return (
    <div className='flex h-full min-h-0 flex-col'>
      <div className='flex shrink-0 items-center gap-2 border-b border-(--border-neutral-light) py-4 pr-3 pl-4'>
        <h3 className='min-w-0 flex-1 truncate text-(--content-neutral-medium) t14-semibold'>
          Option
        </h3>
      </div>
      <div className='flex shrink-0 items-center gap-2 py-4 pr-3 pl-4'>
        <span className='min-w-0 flex-1 truncate text-(--content-neutral-medium) t12-medium'>
          Setup condition
        </span>
        <PanelIconButton Icon={X} label='Close condition setup' onPress={onClose} />
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto'>
        <ConditionEditor
          targets={targets}
          options={options}
          actions={actions}
          pageIdOf={pageIdOf}
          className='pt-0'
        />
      </div>
    </div>
  );
}
