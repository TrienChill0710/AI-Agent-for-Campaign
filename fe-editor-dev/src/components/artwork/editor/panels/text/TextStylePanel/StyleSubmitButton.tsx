import type React from 'react';
import { useState } from 'react';

export default function StyleSubmitButton({
  label,
  disabled,
  onSubmit,
}: {
  label: string;
  disabled: boolean;
  onSubmit: () => void;
}): React.ReactElement {
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className='shrink-0 px-4 py-5'>
      <button
        type='button'
        onClick={() => {
          if (disabled || submitting) return;
          setSubmitting(true);
          onSubmit();
        }}
        disabled={disabled || submitting}
        className='flex h-8 w-full cursor-pointer items-center justify-center rounded-lg bg-(--background-primary-default) transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40'
      >
        <span className='t12-bold text-white'>{label}</span>
      </button>
    </div>
  );
}
