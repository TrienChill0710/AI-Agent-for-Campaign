'use client';

import { ChevronLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import toast from '@/components/system/Toast/Toast';
import {
  OPTION_TYPE_FAMILIES,
  OPTION_UPLOAD_TYPES,
  OPTION_VALUE_TYPES,
} from '@/constants/campaign.constants';
import type {
  CampaignOption,
  SavedOptionTemplate,
} from '@makeit-pod/core/personalization/options/types';
import { type OptionActions, optionsReferencingValue } from '../optionActions';
import PanelIconButton from '../PanelIconButton';
import { optionPlanEntryOf } from '../preview/fields/layerOptionFields';
import { useOptionSource } from '../preview/OptionSources';
import { isDatePickerOption } from '@/lib/campaign/campaignOptionSets';
import ConditionEditor from './condition/ConditionEditor';
import DatePickerForm from './DatePickerForm';
import FixedTypeOptionForm from './FixedTypeOptionForm';
import SavedTemplatesMenu from './SavedTemplatesMenu';
import SaveTemplatePopover from './SaveTemplatePopover';
import TextInputForm from './TextInputForm';
import UploadForm from './UploadForm';
import ValueListForm from './ValueListForm';

type DetailTab = 'setting' | 'condition';

const INPUT_FORMAT_LABELS: Record<string, string> = {
  WORD_LIST: 'Word list',
  URL: 'Link',
};

const fixedTypeLabelOf = (apiType: string) => {
  const words = apiType.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const DETAIL_TAB_ITEMS = [
  { id: 'setting', label: 'Setting' },
  { id: 'condition', label: 'Condition' },
];

const STANDARD_FACETS: readonly string[] = [
  'LAYOUT_SELECTOR',
  'BASELINE',
  'PERSONALIZATION_UPLOAD',
  'PERSONALIZATION_ASSETS',
];

interface OptionDetailPanelProps {
  option: CampaignOption;
  options: CampaignOption[];
  actions: OptionActions;
  pageIdOf?: (option: CampaignOption) => number | null;
  templates: SavedOptionTemplate[];
  isTemplatesLoading: boolean;
  onSaveTemplate: (name: string) => Promise<boolean>;
  onRenameTemplate: (templateId: string, name: string) => Promise<boolean>;
  onDeleteTemplate: (templateId: string) => Promise<boolean>;
  onApplyTemplate: (templateId: string) => void;
  onBack: () => void;
}

export default function OptionDetailPanel({
  option,
  options,
  actions,
  pageIdOf,
  templates,
  isTemplatesLoading,
  onSaveTemplate,
  onRenameTemplate,
  onDeleteTemplate,
  onApplyTemplate,
  onBack,
}: OptionDetailPanelProps) {
  const [tab, setTab] = useState<DetailTab>('setting');
  const sourceLayer = useOptionSource(option)?.layer ?? null;
  const { origin, type, sourceBinding, unmappedApiType } = option;
  const fixedTypeLabel = useMemo(() => {
    if (unmappedApiType) return fixedTypeLabelOf(unmappedApiType);
    const format = optionPlanEntryOf(sourceLayer, { origin, type, sourceBinding })?.input.format;
    return format ? (INPUT_FORMAT_LABELS[format] ?? fixedTypeLabelOf(format)) : null;
  }, [sourceLayer, origin, type, sourceBinding, unmappedApiType]);
  const isTypeLocked =
    fixedTypeLabel !== null ||
    (sourceBinding?.facet !== undefined && !STANDARD_FACETS.includes(sourceBinding.facet));

  const handleSaveTemplate = async (name: string) => {
    if (await onSaveTemplate(name)) toast.success('Save successfully');
  };

  const handleRenameTemplate = async (templateId: string, name: string) => {
    if (await onRenameTemplate(templateId, name)) toast.success('Template renamed');
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (await onDeleteTemplate(templateId)) toast.success('Template deleted');
  };

  const formProps = {
    option,
    onLabelChange: (label: string) => actions.updateOption(option.id, { label }),
    onTypeChange: (type: CampaignOption['type']) => actions.changeType(option.id, type),
    onSettingsChange: (patch: Partial<CampaignOption['settings']>) =>
      actions.updateSettings(option.id, patch),
    allowedTypes: sourceBinding?.capability
      ? OPTION_TYPE_FAMILIES.find((family) => family.includes(type))
      : undefined,
  };

  const renderForm = () => {
    if (isDatePickerOption(option)) return <DatePickerForm {...formProps} />;
    if (fixedTypeLabel) return <FixedTypeOptionForm {...formProps} typeLabel={fixedTypeLabel} />;
    if (OPTION_UPLOAD_TYPES.includes(option.type)) {
      return (
        <UploadForm
          {...formProps}
          onUpload={(file) => actions.uploadInitialImage(option.id, file)}
        />
      );
    }
    if (OPTION_VALUE_TYPES.includes(option.type)) {
      return (
        <ValueListForm
          {...formProps}
          isTypeLocked={isTypeLocked}
          conditionUsersOf={(valueId) =>
            optionsReferencingValue(options, option.id, valueId).map((item) => item.label)
          }
          onValueChange={(valueId, patch) => actions.updateValue(option.id, valueId, patch)}
          onReorder={(from, to) => actions.reorderValues(option.id, from, to)}
          onAddValue={() => actions.addValue(option.id)}
          onRemoveValue={(valueId) => actions.removeValue(option.id, valueId)}
          onChangeThumbnail={(valueId, value) =>
            actions.changeValueThumbnail(option.id, valueId, value)
          }
        />
      );
    }
    return <TextInputForm {...formProps} />;
  };

  return (
    <div data-panel className='flex h-full min-h-0 flex-col'>
      <div className='shrink-0 border-b border-(--border-neutral-light)'>
        <div className='flex items-center gap-2 px-3 py-4'>
          <PanelIconButton Icon={ChevronLeft} label='Back to options' onPress={onBack} />
          <h3 className='min-w-0 flex-1 truncate text-(--content-neutral-medium) t14-semibold'>
            {option.label}
          </h3>
          {isTypeLocked ? null : (
            <>
              <SavedTemplatesMenu
                templates={templates}
                isLoading={isTemplatesLoading}
                selectedId={option.templateId}
                onSelect={onApplyTemplate}
                onRename={handleRenameTemplate}
                onDelete={handleDeleteTemplate}
              />
              <SaveTemplatePopover onSave={(name) => void handleSaveTemplate(name)} />
            </>
          )}
        </div>
        <div className='px-4 pb-4'>
          <SegmentedTab
            items={DETAIL_TAB_ITEMS}
            size='small'
            fullWidth
            selectedKey={tab}
            onSelectionChange={(key) => setTab(key as DetailTab)}
            aria-label='Option detail tabs'
          />
        </div>
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto'>
        {tab === 'setting' ? (
          renderForm()
        ) : (
          <ConditionEditor
            targets={[option]}
            options={options}
            actions={actions}
            pageIdOf={pageIdOf}
          />
        )}
      </div>
    </div>
  );
}
