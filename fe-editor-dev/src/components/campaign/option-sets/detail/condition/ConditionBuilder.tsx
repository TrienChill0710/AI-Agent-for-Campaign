'use client';

import classNames from 'classnames';
import { Plus } from 'lucide-react';
import { Fragment } from 'react';
import { Button as RACButton } from 'react-aria-components';
import ConditionArrow from '@/assets/icons/campaign/condition-arrow.svg';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { CONDITION_LOGIC_ITEMS } from '@/constants/campaign.constants';
import type {
  ConditionLogic,
  OptionCondition,
} from '@makeit-pod/core/personalization/conditions/types';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import ConditionRow from './ConditionRow';
import ConditionShowField from './ConditionShowField';

interface ConditionBuilderProps {
  targets: CampaignOption[];
  sources: CampaignOption[];
  conditions: OptionCondition[];
  logic: ConditionLogic;
  onAdd: () => void;
  onUpdate: (conditionId: string, patch: Partial<OptionCondition>) => void;
  onRemove: (conditionId: string) => void;
  onLogicChange: (logic: ConditionLogic) => void;
  className?: string;
}

const BLOCK_CLASS = 'flex w-full flex-col gap-3 rounded-2xl bg-(--background-common-canvas) p-3';

export default function ConditionBuilder({
  targets,
  sources,
  conditions,
  logic,
  onAdd,
  onUpdate,
  onRemove,
  onLogicChange,
  className,
}: ConditionBuilderProps) {
  return (
    <div className={classNames('flex w-full flex-col items-center gap-6 p-4', className)}>
      <div className='flex w-full flex-col items-center'>
        <div className={BLOCK_CLASS}>
          <p className='text-(--content-primary-default) t12-semibold'>Show</p>
          <div className='flex w-full flex-col gap-3'>
            {targets.map((target) => (
              <ConditionShowField key={target.id} option={target} />
            ))}
          </div>
        </div>
        <div className='flex h-12 w-0 items-center justify-center'>
          <ConditionArrow
            width={48}
            height={6}
            className='shrink-0 rotate-90 text-(--border-neutral-light-hover)'
            aria-hidden='true'
          />
        </div>
        <div className={BLOCK_CLASS}>
          <p className='text-(--content-info-default) t12-semibold'>When</p>
          <div className='flex w-full flex-col gap-3'>
            {conditions.map((condition, index) => (
              <Fragment key={condition.id}>
                {index > 0 && (
                  <Select
                    aria-label='Condition logic'
                    selectedKey={logic}
                    onSelectionChange={(key) => onLogicChange(key as ConditionLogic)}
                    className='w-auto! min-w-0! self-start'
                    triggerClassName='h-4! w-auto! gap-1! rounded-none! border-0! bg-transparent! p-0! shadow-none!'
                    valueClassName='t12-semibold! text-(--content-neutral-strong)'
                    chevronClassName='text-(--content-neutral-strong)'
                  >
                    {CONDITION_LOGIC_ITEMS.map((item) => (
                      <SelectItem key={item.id} id={item.id} className='t12-regular!'>
                        {item.label}
                      </SelectItem>
                    ))}
                  </Select>
                )}
                <ConditionRow
                  condition={condition}
                  sources={sources}
                  onChange={(patch) => onUpdate(condition.id, patch)}
                  onRemove={() => onRemove(condition.id)}
                />
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      <RACButton
        className='flex cursor-pointer items-center gap-2 text-(--content-neutral-medium) t12-medium'
        onPress={onAdd}
      >
        <Plus size={16} aria-hidden='true' />
        Add condition
      </RACButton>
    </div>
  );
}
