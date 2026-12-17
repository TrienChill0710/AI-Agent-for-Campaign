import { PencilRuler, Scaling } from 'lucide-react';
import type React from 'react';
import { Button } from 'react-aria-components';
import Tooltip from '@/components/system/Tooltip/Tooltip';

interface TextSizeModeToggleProps {
  scaleText: boolean | null;
  onChange: (scaleText: boolean) => void;
}

const itemClass = (selected: boolean) =>
  `flex h-6 w-7 cursor-pointer items-center justify-center rounded-lg outline-none transition-colors ${
    selected
      ? 'bg-(--background-common-surface) text-(--content-neutral-strong)'
      : 'text-(--content-neutral-medium) hover:text-(--content-neutral-strong)'
  }`;

export default function TextSizeModeToggle({
  scaleText,
  onChange,
}: TextSizeModeToggleProps): React.ReactElement {
  return (
    <div className='flex h-8 items-center gap-1 rounded-xl border border-(--border-neutral-light) bg-(--background-neutral-light) p-1'>
      <Tooltip content='Scale'>
        <Button
          aria-label='Scale'
          aria-pressed={scaleText === true}
          onPress={() => onChange(true)}
          className={itemClass(scaleText === true)}
        >
          <Scaling size={16} />
        </Button>
      </Tooltip>
      <Tooltip content='Manual'>
        <Button
          aria-label='Manual'
          aria-pressed={scaleText === false}
          onPress={() => onChange(false)}
          className={itemClass(scaleText === false)}
        >
          <PencilRuler size={16} />
        </Button>
      </Tooltip>
    </div>
  );
}
