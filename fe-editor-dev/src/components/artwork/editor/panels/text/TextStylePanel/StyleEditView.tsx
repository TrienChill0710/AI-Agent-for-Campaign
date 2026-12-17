import type React from 'react';
import { ArrowLeft, X } from 'lucide-react';
import TextField from '@/components/system/TextField/TextField';
import IconButton from '@/components/system/IconButton/IconButton';
import type { StyleDraft } from './types';
import DraftTypography from './DraftTypography';
import StylePreview from './StylePreview';
import StyleSubmitButton from './StyleSubmitButton';

export default function StyleEditView({
  draft,
  onDraftChange,
  onSave,
  onBack,
  onClose,
}: {
  draft: StyleDraft;
  onDraftChange: (patch: Partial<StyleDraft>) => void;
  onSave: () => void;
  onBack: () => void;
  onClose: () => void;
}): React.ReactElement {
  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex shrink-0 items-center gap-2 px-4 pt-5'>
        <IconButton
          size='24'
          icon={<ArrowLeft className='text-(--content-neutral-medium)' size={16} />}
          onPress={onBack}
          aria-label='Back'
          className='rounded-lg!'
        />
        <p className='t12-semibold flex-1 truncate text-(--content-neutral-medium)'>
          Text style <span className='text-(--content-neutral-light)'>/ Edit</span>
        </p>
        <IconButton
          size='24'
          icon={<X className='text-(--content-neutral-medium)' size={16} />}
          onPress={onClose}
          aria-label='Close'
          className='rounded-lg!'
        />
      </div>

      <div className='min-h-0 flex-1 px-4 pt-4'>
        <StylePreview family={draft.family} weight={draft.weight} fontSize={draft.size} />

        <div className='pb-4'>
          <TextField
            aria-label='Style name'
            size='xs'
            value={draft.name}
            onChange={(name) => onDraftChange({ name })}
            placeholder='Style name'
          />
        </div>

        <DraftTypography draft={draft} onChange={onDraftChange} />
        <div className='h-4' />
      </div>

      <StyleSubmitButton label='Save change' disabled={!draft.name.trim()} onSubmit={onSave} />
    </div>
  );
}
