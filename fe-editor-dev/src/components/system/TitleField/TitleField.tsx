import { useCallback, useEffect, useRef, useState } from 'react';
import type { TextFieldProps as RACTextFieldProps } from 'react-aria-components';
import { Input, TextField as RACTextField } from 'react-aria-components';
import styles from '@/styles/system/TitleField.module.css';

export interface TitleFieldProps extends Omit<RACTextFieldProps, 'className'> {
  placeholder?: string;
  className?: string;
}

export default function TitleField({
  placeholder = 'Untitled Library',
  className,
  ...props
}: TitleFieldProps) {
  const [inputWidth, setInputWidth] = useState<number | undefined>(undefined);
  const mirrorRef = useRef<HTMLSpanElement>(null);

  const syncWidth = useCallback(
    (value: string) => {
      if (mirrorRef.current) {
        mirrorRef.current.textContent = value || placeholder;
        setInputWidth(mirrorRef.current.scrollWidth + 2);
      }
    },
    [placeholder],
  );

  useEffect(() => {
    syncWidth((props.value as string) ?? (props.defaultValue as string) ?? '');
  }, [props.value, props.defaultValue, syncWidth]);

  return (
    <RACTextField
      {...props}
      className={[styles.root, className].filter(Boolean).join(' ')}
      onChange={(v) => {
        syncWidth(v);
        props.onChange?.(v);
      }}
    >
      <span ref={mirrorRef} className={styles.mirror} aria-hidden='true' />
      <Input
        className={styles.input}
        placeholder={placeholder}
        style={inputWidth ? { width: inputWidth } : undefined}
      />
    </RACTextField>
  );
}
