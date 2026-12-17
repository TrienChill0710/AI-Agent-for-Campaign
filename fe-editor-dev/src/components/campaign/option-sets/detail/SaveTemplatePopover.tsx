'use client';

import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import { DialogTrigger } from 'react-aria-components';
import Popover from '@/components/system/Popover/Popover';
import styles from '../../Campaign.module.css';
import PanelIconButton from '../PanelIconButton';
import TemplateNameDialog from './TemplateNameDialog';

const templatePopoverClass = `${styles.popover} w-50 rounded-xl! border-0! bg-(--background-common-inverse)`;

interface SaveTemplatePopoverProps {
  onSave: (name: string) => void;
}

export default function SaveTemplatePopover({ onSave }: SaveTemplatePopoverProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSave = (name: string) => {
    onSave(name);
    setIsOpen(false);
  };

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <PanelIconButton Icon={Bookmark} label='Save option' tooltip='Save as template' />
      <Popover placement='bottom end' className={templatePopoverClass}>
        <TemplateNameDialog title='New template' onSave={handleSave} />
      </Popover>
    </DialogTrigger>
  );
}
