'use client';

import { Type } from 'lucide-react';
import type React from 'react';
import { Button as RACButton } from 'react-aria-components';
import AngleSpecialText from '@/assets/images/artwork/specialText/angle.svg';
import ArchSpecialText from '@/assets/images/artwork/specialText/arch.svg';
import FlagSpecialText from '@/assets/images/artwork/specialText/flag.svg';
import RiseSpecialText from '@/assets/images/artwork/specialText/rise.svg';
import Template1 from '@/assets/images/artwork/template/template-1.svg';
import Template2 from '@/assets/images/artwork/template/template-2.svg';
import Template3 from '@/assets/images/artwork/template/template-3.svg';
import Template4 from '@/assets/images/artwork/template/template-4.svg';
import Template5 from '@/assets/images/artwork/template/template-5.svg';
import Template6 from '@/assets/images/artwork/template/template-6.svg';
import Divider from '@/components/common/Divider';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import { textWarpUI } from '@/components/artwork/editor/textWarpKinds';
import type { ArtworkTextWarpUI } from '@/components/artwork/editor/textWarps/textWarpUI';
import PresetPanelHeader from '../shared/PresetPanelHeader';
import type { SpecialTextPresetId } from '@makeit-pod/core/artwork/layers/text/specialTextPresets';
import type { WaveTextPreset } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

type SvgComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

type SpecialTextEntry = {
  key: string;
  label: string;
  Icon: SvgComponent;
  warp?: SpecialTextPresetId;
  wavePreset?: WaveTextPreset;
};

const DESIGN_SPECIAL_TEXT = ['arch', 'circle', 'angle', 'rise', 'wave', 'flag', 'distort'];

const UNBUILT_SPECIAL_TEXT: Record<string, { label: string; Icon: SvgComponent }> = {
  arch: { label: 'Arch', Icon: ArchSpecialText },
  angle: { label: 'Angle', Icon: AngleSpecialText },
  rise: { label: 'Rise', Icon: RiseSpecialText },
  flag: { label: 'Flag', Icon: FlagSpecialText },
};

const WAVE_PRESETS: Partial<Record<string, WaveTextPreset>> = {
  arch: 'arch',
  angle: 'angle',
  rise: 'rise',
  wave: 'wave',
  flag: 'flag',
};

const NOT_IN_PLUGIN_LIST = [...DESIGN_SPECIAL_TEXT, 'wrap'];

const REGISTERED_WARPS = Object.values(textWarpUI).filter(
  (ui): ui is ArtworkTextWarpUI => ui !== undefined,
);
const warpEntry = (ui: ArtworkTextWarpUI): SpecialTextEntry => ({
  key: ui.type,
  label: ui.label,
  Icon: ui.Icon,
  warp: ui.type,
});

const SPECIAL_TEXT: SpecialTextEntry[] = [
  ...DESIGN_SPECIAL_TEXT.map((key) => {
    const ui = REGISTERED_WARPS.find((warp) => warp.type === key);
    const entry = ui ? warpEntry(ui) : { key, ...UNBUILT_SPECIAL_TEXT[key] };
    return { ...entry, wavePreset: WAVE_PRESETS[key] };
  }),
  ...REGISTERED_WARPS.filter((ui) => !NOT_IN_PLUGIN_LIST.includes(ui.type)).map(warpEntry),
];

const TEXT_TEMPLATES: Array<{
  id: string;
  label: string;
  Preview: SvgComponent;
  viewBox: string;
}> = [
  { id: 'template-1', label: 'Happy Birthday', Preview: Template1, viewBox: '0 0 90 31' },
  { id: 'template-2', label: 'Step Into Nature', Preview: Template2, viewBox: '0 0 103 29' },
  { id: 'template-3', label: 'Theodore Wores', Preview: Template3, viewBox: '0 0 94 40' },
  { id: 'template-4', label: 'Record', Preview: Template4, viewBox: '0 0 97 21' },
  { id: 'template-5', label: 'Yard Sale', Preview: Template5, viewBox: '0 0 95 28' },
  { id: 'template-6', label: 'Your Meme', Preview: Template6, viewBox: '0 0 84 17' },
];

function SpecialTextButton({
  label,
  Icon,
  onPress,
}: {
  label: string;
  Icon: SvgComponent;
  onPress?: () => void;
}): React.ReactElement {
  return (
    <Tooltip content={label} placement='top' delay={1500}>
      <RACButton
        aria-label={label}
        onPress={onPress}
        className='group cursor-pointer relative h-12 w-full overflow-hidden rounded-lg'
      >
        <div className='flex h-full w-full items-center justify-center rounded-lg bg-(--background-neutral-light) text-(--content-neutral-medium) transition-colors group-hover:bg-(--background-neutral-light-hover)'>
          <Icon className='h-auto max-h-full w-auto max-w-full' />
        </div>
      </RACButton>
    </Tooltip>
  );
}

function TemplateCard({
  label,
  Preview,
  viewBox,
}: {
  label: string;
  Preview: SvgComponent;
  viewBox: string;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={label}
      className='group relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-lg bg-(--background-neutral-light) p-0.75'
    >
      <Preview viewBox={viewBox} className='h-auto max-h-full w-auto max-w-full' />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 rounded-lg bg-(--background-overlay-hover) opacity-0 transition-opacity group-hover:opacity-100'
      />
    </button>
  );
}

export default function TextPresetPanel({
  onClose,
  onAddText,
  onAddSpecialText,
  onAddWaveText,
}: {
  onClose: () => void;
  onAddText: () => void;
  onAddSpecialText: (type: SpecialTextPresetId) => void;
  onAddWaveText: (preset: WaveTextPreset) => void;
}): React.ReactElement {
  return (
    <section
      className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label='Text presets'
    >
      <PresetPanelHeader title='Text' onClose={onClose} />

      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-5'>
        <div className='px-4'>
          <Button
            variant='fill'
            color='neutral'
            size='medium'
            onPress={onAddText}
            icon='left'
            iconElement={<Type size={20} strokeWidth={2} />}
            className='w-full justify-center'
            wrapperClassName='flex w-full'
          >
            Add a textbox
          </Button>
        </div>

        <Divider />

        <div className='flex flex-col gap-4 px-4'>
          <Text size='12' weight='semibold' color='muted'>
            Special Text
          </Text>
          <div className='grid grid-cols-4 gap-2'>
            {SPECIAL_TEXT.map(({ key, label, Icon, warp, wavePreset }) => (
              <SpecialTextButton
                key={key}
                label={label}
                Icon={Icon}
                onPress={
                  wavePreset
                    ? () => onAddWaveText(wavePreset)
                    : warp
                      ? () => onAddSpecialText(warp)
                      : undefined
                }
              />
            ))}
          </div>
        </div>

        <Divider />

        <div className='flex flex-col gap-4 px-4'>
          <Text size='12' weight='semibold' color='muted'>
            Template
          </Text>
          <div className='grid grid-cols-2 gap-3'>
            {TEXT_TEMPLATES.map((template) => (
              <TemplateCard
                key={template.id}
                label={template.label}
                Preview={template.Preview}
                viewBox={template.viewBox}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
