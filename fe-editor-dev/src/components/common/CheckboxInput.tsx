import type React from 'react';
import Checkbox from '@/components/system/Checkbox/Checkbox';

interface CheckboxInputProps {
  checked?: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  onClick?: (e: React.MouseEvent) => void;
}

const CheckboxInput = ({ checked, indeterminate, onChange, onClick }: CheckboxInputProps) => {
  return (
    <div onClick={onClick}>
      <Checkbox
        isSelected={!!checked}
        isIndeterminate={indeterminate}
        onChange={(isSelected) => onChange?.(isSelected)}
      />
    </div>
  );
};

export default CheckboxInput;
