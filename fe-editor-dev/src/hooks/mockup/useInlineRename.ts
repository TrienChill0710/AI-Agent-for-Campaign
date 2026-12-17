'use client';

import { useState, useRef, useEffect } from 'react';
import { useRenameMockup } from './useRenameMockup';

export function useInlineRename(id: string, name: string) {
  const renameMutation = useRenameMockup();
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);
  const [hasError, setHasError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditValue(name);
    setHasError(false);
    setIsEditing(true);
  };

  const save = () => {
    const trimmed = editValue.trim();
    if (!trimmed) {
      setHasError(true);
      inputRef.current?.focus();
      return;
    }
    renameMutation.mutate(
      { path: { id: parseInt(id, 10) }, body: { name: trimmed } },
      { onError: () => setIsEditing(true) },
    );
    setIsEditing(false);
    setHasError(false);
  };

  const cancel = () => {
    setEditValue(name);
    setHasError(false);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    } else if (e.key === 'Escape') {
      cancel();
    }
  };

  // Click outside → re-focus; show error if empty
  const handleBlur = () => {
    if (!editValue.trim()) setHasError(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return {
    isEditing,
    editValue,
    setEditValue,
    hasError,
    setHasError,
    inputRef,
    startEditing,
    save,
    cancel,
    handleKeyDown,
    handleBlur,
  };
}
