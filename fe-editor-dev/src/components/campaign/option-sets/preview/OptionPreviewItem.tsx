'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import classNames from 'classnames';
import { Copy, type LucideIcon, Pen, Trash } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button as RACButton } from 'react-aria-components';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import {
  OPTION_UPLOAD_TYPES,
  OPTION_VALUE_TYPES,
  PREVIEW_HELP_TEXT_PLACEHOLDER,
} from '@/constants/campaign.constants';
import type { OptionPreviewValue } from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { detailIconButtonClass } from '../detail/detailStyles';
import { isDatePickerOption } from '@/lib/campaign/campaignOptionSets';
import { isStarMapSearchOption } from '@/lib/campaign/starMapSearchValue';
import DatePreviewField from './fields/DatePreviewField';
import DropdownPreviewField from './fields/DropdownPreviewField';
import StarMapSearchPreviewField from './fields/StarMapSearchPreviewField';
import SwatchPreviewField from './fields/SwatchPreviewField';
import TextPreviewField from './fields/TextPreviewField';
import UploadPreviewField from './fields/UploadPreviewField';
import { inputOptionFieldOf, optionPlanEntryOf } from './fields/layerOptionFields';
import { useOptionSource } from './OptionSources';
import PreviewLabel from './PreviewLabel';
import type { PreviewFieldProps, PreviewItemBuyer, PreviewItemSetup } from './types';

const DROPDOWN_TYPES: CampaignOption['type'][] = ['dropdown', 'dropdown_swatch'];

const renderField = (props: PreviewFieldProps) => {
  const { type } = props.option;
  if (isDatePickerOption(props.option)) return <DatePreviewField {...props} />;
  if (isStarMapSearchOption(props.option)) return <StarMapSearchPreviewField {...props} />;
  if (OPTION_UPLOAD_TYPES.includes(type)) return <UploadPreviewField {...props} />;
  if (DROPDOWN_TYPES.includes(type)) return <DropdownPreviewField {...props} />;
  if (OPTION_VALUE_TYPES.includes(type)) return <SwatchPreviewField {...props} />;
  return <TextPreviewField {...props} />;
};

interface OptionPreviewItemProps {
  option: CampaignOption;
  value: OptionPreviewValue;
  onChange: (patch: Partial<OptionPreviewValue>) => void;
  setup?: PreviewItemSetup;
  buyer?: PreviewItemBuyer;
}

function ItemAction({
  Icon,
  label,
  tooltip,
  onPress,
}: {
  Icon: LucideIcon;
  label: string;
  tooltip: string;
  onPress: () => void;
}) {
  return (
    <Tooltip content={tooltip} offset={6}>
      <RACButton aria-label={label} className={detailIconButtonClass} onPress={onPress}>
        <Icon size={12} aria-hidden='true' />
      </RACButton>
    </Tooltip>
  );
}

export default function OptionPreviewItem({
  option,
  value,
  onChange,
  setup,
  buyer,
}: OptionPreviewItemProps) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: option.id,
    disabled: !setup,
  });
  const [isHovered, setIsHovered] = useState(false);
  const { settings } = option;
  const isInteractive = Boolean(setup || buyer);
  const isSelected = setup?.isSelected ?? false;
  const isHoverActive = setup ? setup.isHovered : Boolean(buyer && isHovered);
  const isActive = isSelected || isHoverActive || isDragging;
  const onEdit = setup?.onEdit ?? buyer?.onEdit;
  const source = useOptionSource(option);
  const sourceLayer = source?.layer ?? null;
  const { origin, type, sourceBinding } = option;
  // Memoized: the fields key their checks on `input`, which a kind may build on each call.
  const planned = useMemo(
    () => optionPlanEntryOf(sourceLayer, { origin, type, sourceBinding }),
    [sourceLayer, origin, type, sourceBinding],
  );
  const InputField = inputOptionFieldOf(planned?.input);

  const handleHoverChange = (hovered: boolean) => {
    setIsHovered(hovered);
    setup?.onHoverChange(hovered);
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      className={classNames(
        'group relative flex w-full shrink-0 flex-col gap-2 rounded-2xl p-3 transition-colors',
        isActive && 'bg-(--background-neutral-light)',
        isInteractive && !isActive && 'hover:bg-(--background-neutral-light)',
      )}
      onPointerEnter={() => handleHoverChange(true)}
      onPointerLeave={() => handleHoverChange(false)}
      {...(setup ? listeners : undefined)}
    >
      <div className='flex w-full items-start gap-4'>
        <PreviewLabel label={option.label} required={settings.required} />
        {onEdit && (
          <span className='invisible flex shrink-0 items-center gap-2 group-hover:visible'>
            <ItemAction Icon={Pen} label={`Edit ${option.label}`} tooltip='Edit' onPress={onEdit} />
            {setup && (
              <>
                <ItemAction
                  Icon={Copy}
                  label={`Copy ${option.label}`}
                  tooltip='Duplicate'
                  onPress={setup.onCopy}
                />
                <ItemAction
                  Icon={Trash}
                  label={`Remove ${option.label}`}
                  tooltip='Remove'
                  onPress={setup.onRemove}
                />
              </>
            )}
          </span>
        )}
      </div>
      {InputField && planned && sourceLayer ? (
        <InputField
          option={option}
          value={value}
          isActive={isActive}
          onChange={onChange}
          input={planned.input}
          sourceLayer={sourceLayer}
          facet={planned.facet}
        />
      ) : (
        renderField({ option, value, isActive, onChange })
      )}
      {settings.helpTextEnabled && (
        <p className='w-full text-(--content-neutral-medium) t12-regular'>
          {settings.helpText || PREVIEW_HELP_TEXT_PLACEHOLDER}
        </p>
      )}
      {setup && (
        <span
          className='-bottom-3.5 -translate-x-1/2 invisible absolute left-1/2 whitespace-nowrap rounded-b bg-(--background-neutral-light) px-2 py-1 text-(--content-neutral-medium) t10-medium group-hover:visible'
          aria-hidden='true'
        >
          Drag to reorder
        </span>
      )}
    </div>
  );
}
