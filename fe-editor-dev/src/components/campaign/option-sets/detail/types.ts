import type {
  CampaignOption,
  OptionSettings,
  OptionType,
} from '@makeit-pod/core/personalization/options/types';

export interface OptionFormProps {
  option: CampaignOption;
  onLabelChange: (label: string) => void;
  onTypeChange: (type: OptionType) => void;
  onSettingsChange: (patch: Partial<OptionSettings>) => void;
  allowedTypes?: readonly OptionType[];
}
