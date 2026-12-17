'use client';

import type React from 'react';
import { useState } from 'react';
import {
  findTextStyle,
  toStyleDraft,
  useTextStyleStore,
  type TextStyle,
} from '@/stores/artwork/textStyleStore';
import { DEFAULT_DRAFT, type PanelView, type StyleDraft } from './types';
import StyleListView from './StyleListView';
import StyleCreateView from './StyleCreateView';
import StyleEditView from './StyleEditView';

export { DEFAULT_DRAFT } from './types';
export type { StyleDraft } from './types';

interface TextStylePanelProps {
  layerId: string | null;
  createDefaults: () => StyleDraft;
  onApplyStyle: (style: TextStyle) => void;
  onStyleEdited?: (styleId: string, style: TextStyle) => void;
  onClose: () => void;
}

export default function TextStylePanel({
  layerId,
  createDefaults,
  onApplyStyle,
  onStyleEdited,
  onClose,
}: TextStylePanelProps): React.ReactElement {
  const applyToLayer = useTextStyleStore((state) => state.applyToLayer);
  const createTextStyle = useTextStyleStore((state) => state.createTextStyle);
  const updateTextStyle = useTextStyleStore((state) => state.updateTextStyle);

  const [view, setView] = useState<PanelView>('list');
  const [editingStyleId, setEditingStyleId] = useState<string | null>(null);
  const [draft, setDraft] = useState<StyleDraft>(DEFAULT_DRAFT);

  const handleOpenCreate = () => {
    setDraft(createDefaults());
    setView('create');
  };

  const handleOpenEdit = (styleId: string) => {
    const style = findTextStyle(useTextStyleStore.getState().groups, styleId);
    if (!style) return;
    setDraft(toStyleDraft(style));
    setEditingStyleId(styleId);
    setView('edit');
  };

  const handleCreate = (groupId: string) => {
    const name = draft.name.trim() || draft.family;
    const styleId = createTextStyle(groupId, { ...draft, name });
    if (layerId) applyToLayer(layerId, styleId);
    const created = useTextStyleStore
      .getState()
      .groups.flatMap((g) => g.styles)
      .find((s) => s.id === styleId);
    if (created) onApplyStyle(created);
    onClose();
  };

  const handleSaveEdit = () => {
    if (!editingStyleId) {
      setView('list');
      return;
    }
    const original = findTextStyle(useTextStyleStore.getState().groups, editingStyleId);
    const changed =
      !original ||
      (Object.keys(draft) as (keyof StyleDraft)[]).some((key) => draft[key] !== original[key]);

    if (changed) {
      updateTextStyle(editingStyleId, draft);
      const updatedStyle = findTextStyle(useTextStyleStore.getState().groups, editingStyleId);
      if (updatedStyle) onStyleEdited?.(editingStyleId, updatedStyle);
    }
    setView('list');
  };

  const handleDraftChange = (patch: Partial<StyleDraft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <div
      data-panel
      className={`flex flex-col overflow-hidden panel-width-260 ${view === 'create' ? 'height-543' : view === 'edit' ? 'height-504' : 'height-461'}`}
    >
      {view === 'list' && (
        <StyleListView
          layerId={layerId}
          onApplyStyle={onApplyStyle}
          onClose={onClose}
          onOpenCreate={handleOpenCreate}
          onOpenEdit={handleOpenEdit}
        />
      )}
      {view === 'create' && (
        <StyleCreateView
          draft={draft}
          onDraftChange={handleDraftChange}
          onSave={handleCreate}
          onBack={() => setView('list')}
          onClose={onClose}
        />
      )}
      {view === 'edit' && editingStyleId && (
        <StyleEditView
          draft={draft}
          onDraftChange={handleDraftChange}
          onSave={handleSaveEdit}
          onBack={() => setView('list')}
          onClose={onClose}
        />
      )}
    </div>
  );
}
