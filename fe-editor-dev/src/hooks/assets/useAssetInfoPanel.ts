'use client';

import { useState } from 'react';

interface NamedItem {
  id: number;
  name: string;
}

interface UseAssetInfoPanelOptions {
  /** Runs when a changed, non-blank name is committed from the panel. */
  onRename: (id: number, name: string) => void;
}

/** The detail column beside an asset grid: which item it shows and its name draft. */
export function useAssetInfoPanel<T extends NamedItem>(
  items: T[],
  { onRename }: UseAssetInfoPanelOptions,
) {
  const [showDetail, setShowDetail] = useState(false);
  const [infoId, setInfoId] = useState<number | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [savedName, setSavedName] = useState('');

  const info = items.find((entry) => entry.id === infoId);

  if (info && info.name !== savedName) {
    setSavedName(info.name);
    if (nameDraft === savedName) setNameDraft(info.name);
  }

  const open = (entry: T) => {
    setInfoId(entry.id);
    setNameDraft(entry.name);
    setSavedName(entry.name);
    setShowDetail(true);
  };

  const close = () => {
    setShowDetail(false);
    setInfoId(null);
  };

  const nameProps = {
    name: nameDraft,
    onNameChange: setNameDraft,
    onNameCommit: () => {
      const next = nameDraft.trim();
      if (!info || !next || next === info.name) return;
      onRename(info.id, next);
    },
    onNameCancel: () => setNameDraft(info?.name ?? ''),
  };

  return {
    /** The items to render; the panel no longer keeps renames of its own. */
    list: items,
    info,
    showDetail,
    toggle: () => setShowDetail((open) => !open),
    open,
    close,
    isActive: (id: number) => showDetail && infoId === id,
    nameProps,
  };
}
