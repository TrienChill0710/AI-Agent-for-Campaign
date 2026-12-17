import type { OptionPreviewValue } from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type {
  PersonalizationFacet,
  PersonalizationInput,
} from '@makeit-pod/core/artwork/plugin/api';

export interface PreviewFieldProps {
  option: CampaignOption;
  value: OptionPreviewValue;
  isActive: boolean;
  onChange: (patch: Partial<OptionPreviewValue>) => void;
}

/** A field for an option whose text holds more than free text (its plan's `input`). */
export interface InputOptionFieldProps<Input extends PersonalizationInput = PersonalizationInput>
  extends PreviewFieldProps {
  input: Input;
  /** The layer the option comes from, which the value is checked against. */
  sourceLayer: SelectableArtworkLayer;
  facet: PersonalizationFacet;
}

export interface PreviewSetup {
  selectedIds: ReadonlySet<string>;
  hoveredId: string | null;
  onHoverChange: (id: string | null) => void;
  onEdit: (id: string) => void;
  onCopy: (id: string) => void;
  onRemove: (id: string) => void;
  onReorder: (from: number, to: number) => void;
}

export interface PreviewItemSetup {
  isSelected: boolean;
  isHovered: boolean;
  onHoverChange: (isHovered: boolean) => void;
  onEdit: () => void;
  onCopy: () => void;
  onRemove: () => void;
}

export interface PreviewBuyer {
  onEdit: (id: string) => void;
}

export interface PreviewItemBuyer {
  onEdit: () => void;
}
