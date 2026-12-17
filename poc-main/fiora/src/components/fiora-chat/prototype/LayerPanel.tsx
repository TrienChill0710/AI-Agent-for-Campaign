'use client';

import {
  ChevronDown,
  Circle,
  Frame,
  Group,
  Image as ImageIcon,
  Layers,
  Lock,
  LockOpen,
  PenTool,
  Sparkles,
  Square,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Checkbox } from '../parts/Checkbox';
import { NameSuggestions } from '../parts/NameSuggestions';
import { type LayerKind, type ProtoLayer, panelRows } from './doc';
import styles from './LayerPanel.module.css';
import { useProto } from './store';

const ICONS: Record<LayerKind, typeof Type> = {
  text: Type,
  image: ImageIcon,
  frame: Frame,
  vector: PenTool,
  group: Group,
  rect: Square,
  ellipse: Circle,
};

const SUGGESTIONS = [
  ['Image - Cat Portrait', 'Image - Personalized Cat', 'Image - Pet Portrait'],
  ['Image - Tabby Cat', 'Image - Kitten Portrait', 'Image - Cat Illustration'],
];

export interface LayerPanelProps {
  onBatchRename: () => void;
  onCreateText: () => void;
}

/** Left panel: Layers (with the agent's signals on its rows) and a Text tab. */
export function LayerPanel({ onBatchRename, onCreateText }: LayerPanelProps) {
  const open = useProto((state) => state.panelOpen);
  const tab = useProto((state) => state.panelTab);
  const dot = useProto((state) => state.panelDot);
  const setPanel = useProto((state) => state.setPanel);

  if (!open)
    return (
      <nav className={styles.rail} aria-label='Panels'>
        <button
          type='button'
          className={styles.railButton}
          aria-label={dot ? 'Layers (changed)' : 'Layers'}
          onClick={() => setPanel(true, 'layers')}
        >
          <Layers size={18} />
          {dot && <i className={styles.dot} />}
        </button>
        <button
          type='button'
          className={styles.railButton}
          aria-label='Text'
          onClick={() => setPanel(true, 'text')}
        >
          <Type size={18} />
        </button>
      </nav>
    );

  return (
    <aside className={styles.panel}>
      <div className={styles.tabs} role='tablist'>
        {(['layers', 'text'] as const).map((item) => (
          <button
            key={item}
            type='button'
            role='tab'
            aria-selected={tab === item}
            className={styles.tab}
            onClick={() => setPanel(true, item)}
          >
            {item === 'layers' ? 'Layers' : 'Text'}
          </button>
        ))}
        <button
          type='button'
          className={styles.close}
          aria-label='Close panel'
          onClick={() => setPanel(false)}
        >
          <X size={16} />
        </button>
      </div>
      {tab === 'layers' ? (
        <LayerList onBatchRename={onBatchRename} />
      ) : (
        <div className={styles.textPanel}>
          <p className={styles.textTitle}>Text</p>
          <button type='button' className={styles.textPreset}>
            Add a heading
          </button>
          <button type='button' className={styles.textPreset}>
            Add body text
          </button>
          <button type='button' className={styles.aiWide} onClick={onCreateText}>
            <Sparkles size={14} aria-hidden='true' />
            Create text with AI
          </button>
        </div>
      )}
    </aside>
  );
}

function LayerList({ onBatchRename }: { onBatchRename: () => void }) {
  const layers = useProto((state) => state.layers);
  const selection = useProto((state) => state.selection);
  const fx = useProto((state) => state.fx);
  const scrollTo = useProto((state) => state.scrollTo);
  const [menu, setMenu] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const rows = panelRows(layers);

  useEffect(() => {
    if (!scrollTo) return;
    list.current
      ?.querySelector(`[data-row="${scrollTo.id}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [scrollTo]);

  return (
    <>
      <div className={styles.header}>
        <span className={styles.heading}>
          {fx.selectionMode ? 'Select layers to rename' : 'Layout #1'}
        </span>
        <div className={styles.menuWrap}>
          <button
            type='button'
            className={styles.aiMenu}
            aria-expanded={menu}
            onClick={() => setMenu((value) => !value)}
          >
            <Sparkles size={12} aria-hidden='true' />
            AI
            <ChevronDown size={12} aria-hidden='true' />
          </button>
          {menu && (
            <div className={styles.menu} role='menu'>
              <button
                type='button'
                role='menuitem'
                className={styles.menuItem}
                disabled={selection.length > 0}
                onClick={() => {
                  setMenu(false);
                  onBatchRename();
                }}
              >
                Batch rename
                {selection.length > 0 && <span>Clear the selection first</span>}
              </button>
            </div>
          )}
        </div>
      </div>
      <div ref={list} className={styles.list} role='tree' aria-label='Layers'>
        {Array.from({ length: fx.skeletonRows }, (_, index) => (
          <div key={`skeleton-${index}`} className={styles.row} data-skeleton=''>
            <span className={styles.iconSkeleton} />
            <span className={styles.nameSkeleton} />
          </div>
        ))}
        {rows.map((layer) => (
          <Row key={layer.id} layer={layer} selected={selection.includes(layer.id)} />
        ))}
      </div>
    </>
  );
}

function Row({ layer, selected }: { layer: ProtoLayer; selected: boolean }) {
  const fx = useProto((state) => state.fx);
  const inline = useProto((state) => state.inline);
  const selection = useProto((state) => state.selection);
  const { setSelection, setFx, update, setInline } = useProto.getState();
  const Icon = ICONS[layer.kind];
  const ghost = fx.ghosts[layer.id];
  const editing = inline?.id === layer.id;

  const toggle = (additive: boolean) => {
    if (additive || fx.selectionMode)
      setSelection(selected ? selection.filter((id) => id !== layer.id) : [...selection, layer.id]);
    else setSelection([layer.id]);
  };

  return (
    <div
      className={styles.row}
      data-row={layer.id}
      data-selected={selected || undefined}
      data-linked={fx.linked === layer.id || undefined}
      data-glow={fx.glow.includes(layer.id) || undefined}
      data-shimmer={fx.rowShimmer.includes(layer.id) || undefined}
      data-pulse={fx.pulse.includes(layer.id) || undefined}
      data-blocked={fx.blocked.includes(layer.id) || undefined}
      role='treeitem'
      aria-selected={selected}
      tabIndex={-1}
      onClick={(event) => !editing && toggle(event.shiftKey || event.metaKey)}
      onKeyDown={(event) => event.key === 'Enter' && !editing && toggle(false)}
      onPointerEnter={() => setFx({ linked: layer.id })}
      onPointerLeave={() =>
        setFx((current) => (current.linked === layer.id ? { linked: null } : {}))
      }
    >
      {fx.selectionMode && (
        <Checkbox
          checked={selected}
          aria-label={`Rename ${layer.name}`}
          onChange={() => toggle(true)}
          onClick={(event) => event.stopPropagation()}
        />
      )}
      <Icon size={14} className={styles.icon} aria-hidden='true' />
      {editing && inline ? (
        <InlineRename layer={layer} />
      ) : fx.nameSkeleton.includes(layer.id) ? (
        <span className={styles.nameSkeleton} role='status' aria-label={`Renaming ${layer.name}`} />
      ) : (
        <span
          className={styles.name}
          onDoubleClick={(event) => {
            event.stopPropagation();
            if (layer.locked) return;
            setSelection([layer.id]);
            setInline({ id: layer.id, draft: layer.name, open: false, loading: false, round: 0 });
          }}
        >
          <span key={layer.name} className={styles.current}>
            {layer.name}
          </span>
          {ghost &&
            (ghost.loading ? (
              <span className={styles.ghostSkeleton} />
            ) : (
              <span className={styles.ghost}>
                {ghost.name}
                {ghost.duplicate && (
                  <i className={styles.warnDot} role='img' aria-label='Duplicate name' />
                )}
              </span>
            ))}
        </span>
      )}
      {(layer.locked || !editing) && (
        <button
          type='button'
          className={styles.lock}
          data-locked={layer.locked || undefined}
          aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
          onClick={(event) => {
            event.stopPropagation();
            update(layer.id, { locked: !layer.locked });
          }}
        >
          {layer.locked ? <Lock size={13} /> : <LockOpen size={13} />}
        </button>
      )}
    </div>
  );
}

/** Rename a layer in place; the AI icon offers name suggestions (no chat). */
function InlineRename({ layer }: { layer: ProtoLayer }) {
  const inline = useProto((state) => state.inline);
  const { setInline, update, setFx } = useProto.getState();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);
  if (!inline) return null;
  const set = (change: Partial<typeof inline>) => {
    const current = useProto.getState().inline;
    if (current) setInline({ ...current, ...change });
  };
  const suggest = (round: number) => {
    set({ open: true, loading: true, round });
    window.setTimeout(() => set({ loading: false }), 600);
  };
  const save = () => {
    const name = inline.draft.trim() || layer.name;
    setInline(null);
    if (name === layer.name) return;
    update(layer.id, { name });
    setFx((fx) => ({ pulse: [...fx.pulse, layer.id] }));
    window.setTimeout(
      () =>
        useProto.getState().setFx((fx) => ({ pulse: fx.pulse.filter((id) => id !== layer.id) })),
      600,
    );
  };
  return (
    <span className={styles.inline}>
      <span
        className={styles.inlineField}
        data-loading={(inline.loading && !inline.open) || undefined}
      >
        <input
          ref={input}
          className={styles.inlineInput}
          aria-label='Layer name'
          value={inline.draft}
          placeholder={inline.hovered}
          onChange={(event) => set({ draft: event.currentTarget.value })}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') save();
            if (event.key === 'Escape') setInline(null);
          }}
          onBlur={() => !useProto.getState().inline?.open && save()}
        />
        {inline.hovered && (
          <span className={styles.inlineGhost} aria-hidden='true'>
            {inline.hovered}
          </span>
        )}
      </span>
      <button
        type='button'
        className={styles.inlineAi}
        aria-label='Suggest names'
        aria-expanded={inline.open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.stopPropagation();
          if (inline.open) set({ open: false });
          else suggest(inline.round);
        }}
      >
        <Sparkles size={13} />
      </button>
      {inline.open && (
        <span className={styles.popover}>
          <NameSuggestions
            names={SUGGESTIONS[inline.round % SUGGESTIONS.length]}
            loading={inline.loading}
            onHover={(name) => set({ hovered: name ?? undefined })}
            onPick={(name) => {
              set({ draft: name, open: false, hovered: undefined });
              input.current?.focus();
            }}
            onGenerateMore={() => suggest(inline.round + 1)}
          />
        </span>
      )}
    </span>
  );
}
