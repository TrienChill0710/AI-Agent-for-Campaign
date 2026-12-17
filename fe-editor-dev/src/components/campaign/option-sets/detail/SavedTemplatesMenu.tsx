'use client';

import { ListPlus, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogTrigger } from 'react-aria-components';
import Popover from '@/components/system/Popover/Popover';
import type { SavedOptionTemplate } from '@makeit-pod/core/personalization/options/types';
import styles from '../../Campaign.module.css';
import PanelIconButton from '../PanelIconButton';
import SavedTemplateRow from './SavedTemplateRow';

interface SavedTemplatesMenuProps {
  templates: SavedOptionTemplate[];
  isLoading?: boolean;
  selectedId: string | null | undefined;
  onSelect: (templateId: string) => void;
  onRename: (templateId: string, name: string) => Promise<unknown>;
  onDelete: (templateId: string) => Promise<unknown>;
}

interface TemplateName {
  id: string;
  name: string;
}

export default function SavedTemplatesMenu({
  templates,
  isLoading = false,
  selectedId,
  onSelect,
  onRename,
  onDelete,
}: SavedTemplatesMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [renaming, setRenaming] = useState<TemplateName | null>(null);
  const [pendingRename, setPendingRename] = useState<TemplateName | null>(null);
  const [deletingIds, setDeletingIds] = useState<string[]>([]);
  const visibleTemplates = templates.filter((template) => !deletingIds.includes(template.id));

  const commitRename = async ({ id, name }: TemplateName) => {
    setPendingRename({ id, name });
    await onRename(id, name);
    setPendingRename((current) => (current?.id === id ? null : current));
  };

  const finishRename = (shouldCommit: boolean) => {
    if (!renaming) return;
    setRenaming(null);
    const name = renaming.name.trim();
    const current = templates.find((template) => template.id === renaming.id);
    if (shouldCommit && current && name !== '' && name !== current.name) {
      void commitRename({ id: renaming.id, name });
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) finishRename(true);
  };

  const handleSelect = (templateId: string) => {
    onSelect(templateId);
    handleOpenChange(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingIds((ids) => [...ids, id]);
    await onDelete(id);
    setDeletingIds((ids) => ids.filter((item) => item !== id));
  };

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={handleOpenChange}>
      <PanelIconButton Icon={ListPlus} label='Saved options' tooltip='Use template' />
      <Popover placement='bottom end' className={`${styles.popover} rounded-xl! border-0!`}>
        <Dialog
          aria-label='Saved options'
          className='flex max-h-80 w-61.5 flex-col gap-1 overflow-y-auto p-1 outline-none'
        >
          {visibleTemplates.length === 0 && (
            <div className='flex h-9 shrink-0 items-center gap-2 px-3 text-(--content-neutral-medium) t14-medium'>
              {isLoading ? (
                <LoaderCircle
                  size={16}
                  className='animate-spin'
                  aria-label='Loading saved options'
                />
              ) : (
                'No saved option'
              )}
            </div>
          )}
          {visibleTemplates.map((template) => (
            <SavedTemplateRow
              key={template.id}
              name={pendingRename?.id === template.id ? pendingRename.name : template.name}
              isSelected={template.id === selectedId}
              renameValue={renaming?.id === template.id ? renaming.name : null}
              onSelect={() => handleSelect(template.id)}
              onRenameStart={() => setRenaming({ id: template.id, name: template.name })}
              onRenameChange={(name) => setRenaming({ id: template.id, name })}
              onRenameCommit={() => finishRename(true)}
              onRenameCancel={() => finishRename(false)}
              onDelete={() => void handleDelete(template.id)}
            />
          ))}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
