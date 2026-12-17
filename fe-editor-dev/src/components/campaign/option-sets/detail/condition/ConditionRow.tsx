'use client';

import { Trash } from 'lucide-react';
import { Input, Button as RACButton, TextField } from 'react-aria-components';
import { SelectItem } from '@/components/system/Select/Select';
import { CONDITION_OPERATORS } from '@/constants/campaign.constants';
import { getOptionValueLabel } from '@makeit-pod/core/personalization/options/options';
import type {
  ConditionOperator,
  OptionCondition,
} from '@makeit-pod/core/personalization/conditions/types';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { detailIconButtonClass } from '../detailStyles';
import { OPTION_TYPE_ICONS } from './conditionIcons';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import ConditionSelect from './ConditionSelect';

interface ConditionRowProps {
  condition: OptionCondition;
  sources: CampaignOption[];
  onChange: (patch: Partial<OptionCondition>) => void;
  onRemove: () => void;
}

const INPUT_CLASS =
  'h-12 min-w-0 flex-1 bg-transparent px-3 text-(--content-neutral-strong) outline-none t12-regular placeholder:text-(--content-neutral-medium)';

export default function ConditionRow({
  condition,
  sources,
  onChange,
  onRemove,
}: ConditionRowProps) {
  const source = sources.find((option) => option.id === condition.optionId) ?? null;
  const operators = source ? CONDITION_OPERATORS[source.type] : [];
  const operator = operators.find((item) => item.id === condition.operator) ?? null;

  const handleSourceChange = (optionId: string) => {
    const next = sources.find((option) => option.id === optionId);
    onChange({
      optionId,
      operator: next ? CONDITION_OPERATORS[next.type][0].id : null,
      value: '',
      valueIds: [],
    });
  };

  const renderValueControl = () => {
    if (!operator || operator.input === 'none') return null;
    if (operator.input === 'values') {
      const values = source?.settings.values ?? [];
      const selectedLabels = values
        .map((value, index) =>
          condition.valueIds.includes(value.id) ? getOptionValueLabel(value, index) : null,
        )
        .filter(Boolean)
        .join(', ');
      return (
        <ConditionSelect
          aria-label='Condition values'
          className='w-auto! flex-1'
          placeholder='Select options'
          selectionMode='multiple'
          value={condition.valueIds}
          onChange={(keys) => onChange({ valueIds: keys.map(String) })}
          renderValue={() => selectedLabels}
        >
          {values.map((value, index) => (
            <SelectItem key={value.id} id={value.id}>
              {getOptionValueLabel(value, index)}
            </SelectItem>
          ))}
        </ConditionSelect>
      );
    }
    return (
      <TextField
        aria-label='Condition value'
        value={condition.value}
        onChange={(value) => onChange({ value })}
        className='flex min-w-0 flex-1 items-center'
      >
        <Input
          className={INPUT_CLASS}
          placeholder={operator.input === 'number' ? '0' : 'Enter value'}
          inputMode={operator.input === 'number' ? 'numeric' : undefined}
        />
        {operator.input === 'number' && (
          <span className='shrink-0 pr-3 text-(--content-neutral-medium) t12-regular'>char</span>
        )}
      </TextField>
    );
  };

  const valueControl = renderValueControl();

  return (
    <div className='flex w-full items-center gap-3'>
      <div className='flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-inverse)'>
        <ConditionSelect
          aria-label='Condition option'
          placeholder='Select options'
          selectedKey={condition.optionId}
          onSelectionChange={(key) => handleSourceChange(String(key))}
        >
          {sources.map((option) => {
            const Icon = OPTION_TYPE_ICONS[option.type];
            return (
              <SelectItem key={option.id} id={option.id} textValue={option.label}>
                <span className='flex items-center gap-2'>
                  <Icon size={16} className='shrink-0' aria-hidden='true' />
                  <span className='truncate'>{option.label}</span>
                </span>
              </SelectItem>
            );
          })}
        </ConditionSelect>
        {source && (
          <div className='flex items-center border-t border-(--border-neutral-light)'>
            <ConditionSelect
              aria-label='Condition operator'
              className={valueControl ? 'w-28.75! shrink-0' : undefined}
              selectedKey={condition.operator}
              onSelectionChange={(key) =>
                onChange({ operator: key as ConditionOperator, value: '', valueIds: [] })
              }
              listboxClassName='t12-regular'
            >
              {operators.map((item) => (
                <SelectItem key={item.id} id={item.id} className='t12-regular!'>
                  {item.label}
                </SelectItem>
              ))}
            </ConditionSelect>
            {valueControl && (
              <>
                <span
                  className='h-12 w-px shrink-0 bg-(--border-neutral-light)'
                  aria-hidden='true'
                />
                {valueControl}
              </>
            )}
          </div>
        )}
      </div>
      <Tooltip content='Remove condition' offset={6}>
        <RACButton
          aria-label='Remove condition'
          className={detailIconButtonClass}
          onPress={onRemove}
        >
          <Trash size={12} aria-hidden='true' />
        </RACButton>
      </Tooltip>
    </div>
  );
}
