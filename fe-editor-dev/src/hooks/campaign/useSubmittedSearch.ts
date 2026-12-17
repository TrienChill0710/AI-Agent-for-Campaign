'use client';

import { useCallback, useState } from 'react';

export function useSubmittedSearch(initialValue = '') {
  const [inputValue, setInputValueState] = useState(initialValue);
  const [submittedValue, setSubmittedValue] = useState(initialValue.trim());

  const setInputValue = useCallback((value: string) => {
    setInputValueState(value);
    if (value.trim() === '') setSubmittedValue('');
  }, []);

  const submit = useCallback(() => {
    setSubmittedValue((prev) => {
      const next = inputValue.trim();
      return prev === next ? prev : next;
    });
  }, [inputValue]);

  const reset = useCallback((value = '') => {
    setInputValueState(value);
    setSubmittedValue(value.trim());
  }, []);

  return { inputValue, setInputValue, submittedValue, submit, reset };
}
