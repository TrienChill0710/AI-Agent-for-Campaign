'use client';

import TextArea from '@/components/system/TextArea/TextArea';
import DetailSection from './DetailSection';

interface CustomCssSectionProps {
  value: string;
  onChange: (value: string) => void;
}

export default function CustomCssSection({ value, onChange }: CustomCssSectionProps) {
  return (
    <DetailSection title='Custom CSS classes' titleGap='gap-4' isLast>
      <TextArea
        aria-label='Custom CSS classes'
        placeholder='eg: Type your name'
        resize='none'
        textareaClassName='h-21.5 min-h-0! px-3! py-2.5! t12-regular!'
        value={value}
        onChange={onChange}
      />
    </DetailSection>
  );
}
