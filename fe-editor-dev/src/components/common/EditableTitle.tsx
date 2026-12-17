'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface EditableTitleProps {
  value?: string;
  onValueChange?: (value: string) => void;
}

export const EditableTitle = ({ value: externalValue = '', onValueChange }: EditableTitleProps) => {
  const [value, setValue] = useState(externalValue);
  const textMeasureRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocus, setIsFocus] = useState(false);

  useEffect(() => {
    setValue(externalValue);
  }, [externalValue]);

  const updateWidth = useCallback(() => {
    if (textMeasureRef.current && inputRef.current) {
      const w = textMeasureRef.current.offsetWidth + 2;
      inputRef.current.style.width = `${w}px`;
    }
  }, []);

  useEffect(() => {
    updateWidth();
  }, [updateWidth]);

  useEffect(() => {
    const id = requestAnimationFrame(updateWidth);
    return () => cancelAnimationFrame(id);
  }, [updateWidth]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
    onValueChange?.(e.target.value);
  };

  return (
    <div className='inline-flex items-center relative py-1.5'>
      <span
        ref={textMeasureRef}
        className='invisible absolute whitespace-pre t24-regular font-bold tracking-[-0.96px]' // design-allow-arbitrary: legacy layout/styling
      >
        {value || 'Enter content...'}
      </span>

      <input
        ref={inputRef}
        onFocus={() => setIsFocus(true)}
        onBlur={() => setIsFocus(false)}
        value={value}
        onChange={handleChange}
        placeholder='Enter content...'
        className={
          /* design-allow-arbitrary: legacy layout/styling */ `t24-regular pb-0.5 font-bold tracking-[-0.96px] outline-none border-b-2 border-dashed transition text-(--content-neutral-strong) bg-transparent ${isFocus ? 'border-(--border-neutral-default)' : 'border-transparent'}`
        }
      />
    </div>
  );
};
