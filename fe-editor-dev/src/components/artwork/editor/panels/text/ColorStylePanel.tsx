'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { ChevronDown, ChevronUp, Plus, X, Settings2 } from 'lucide-react';
import { ColorPickerPopover } from '@/components/editor/panels/PanelPopover';
import SearchField from '@/components/system/SearchField/SearchField';
import TextField from '@/components/system/TextField/TextField';
import { hexToRgba } from '@/lib/editor/color';
import {
  findColorStyle,
  useColorStyleStore,
  type ColorStyle,
} from '@/stores/artwork/colorStyleStore';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import IconButton from '@/components/system/IconButton/IconButton';
import { Collapsible } from '@/components/artwork/editor/panels/shared';

type GradientData = { start: GradientStop; end: GradientStop };

type StyleDraft = {
  name: string;
  color: string;
  opacity: number;
  colorMode: 'solid' | 'gradient';
  gradient: GradientData;
};

type StyleFillPayload = Pick<ColorStyle, 'color' | 'opacity' | 'colorMode' | 'gradient'>;

interface ColorStylePanelProps {
  layerId: string | null;
  createDefaults: () => {
    name: string;
    color: string;
    opacity: number;
    colorMode?: 'solid' | 'gradient';
    gradient?: GradientData;
  };
  onApplyColor: (color: string, opacity: number, gradient?: GradientData) => void;
  onStyleEdited?: (styleId: string, fill: StyleFillPayload) => void;
  onClose: () => void;
}

type EditorState = { mode: 'create'; groupId: string } | { mode: 'edit'; styleId: string } | null;

const DEFAULT_GRADIENT: GradientData = {
  start: { color: '#000000', opacity: 100 },
  end: { color: '#ffffff', opacity: 100 },
};

function swatchStyle(style: ColorStyle): React.CSSProperties {
  if (style.colorMode === 'gradient' && style.gradient) {
    return {
      background: `linear-gradient(135deg, ${style.gradient.start.color}, ${style.gradient.end.color})`,
    };
  }
  if (style.opacity >= 100) return { backgroundColor: style.color };
  const { r, g, b, a } = hexToRgba(style.color, style.opacity);
  const fill = `rgba(${r}, ${g}, ${b}, ${a})`;
  return {
    backgroundImage: `linear-gradient(${fill}, ${fill}), conic-gradient(#e4e4e7 25%, #ffffff 0 50%, #e4e4e7 0 75%, #ffffff 0)`,
    backgroundSize: '100% 100%, 10px 10px',
  };
}

function ColorSwatch({
  style,
  selected,
  onApply,
  onEdit,
}: {
  style: ColorStyle;
  selected: boolean;
  onApply: () => void;
  onEdit: (el: HTMLElement) => void;
}): React.ReactElement {
  return (
    <div className='group/swatch relative size-[31px]'>
      <button
        type='button'
        aria-label={style.name}
        title={style.name}
        onClick={onApply}
        style={swatchStyle(style)}
        className={`size-[31px] cursor-pointer rounded-lg border border-transparent ${
          selected
            ? 'border-2 border-(--border-primary-light-selected)!'
            : 'border-2 hover:border-(--border-primary-light-hover)'
        }`}
      />
      {selected && (
        <button
          type='button'
          aria-label={`Edit ${style.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onEdit(event.currentTarget);
          }}
          className='absolute -right-1 -top-1 flex size-4 cursor-pointer items-center justify-center rounded-sm bg-(--background-neutral-light) text-(--content-neutral-medium) opacity-0 transition-opacity hover:text-(--content-primary-default) group-hover/swatch:opacity-100 hover:bg-(--background-primary-subtle)'
        >
          <Settings2 className='size-3' />
        </button>
      )}
    </div>
  );
}

function AddColorStyle({ onCreate }: { onCreate: (el: HTMLElement) => void }): React.ReactElement {
  return (
    <button
      type='button'
      aria-label='Create new color style'
      onClick={(event) => onCreate(event.currentTarget)}
      className='flex size-[31px] cursor-pointer items-center justify-center rounded-lg border border-dashed border-(--border-neutral-medium) text-(--content-neutral-medium) transition-colors hover:border-(--border-primary-default) hover:text-(--content-primary-default)'
    >
      <Plus size={16} />
    </button>
  );
}

export default function ColorStylePanel({
  layerId,
  createDefaults,
  onApplyColor,
  onStyleEdited,
  onClose,
}: ColorStylePanelProps): React.ReactElement {
  const groups = useColorStyleStore((state) => state.groups);
  const appliedStyleId = useColorStyleStore((state) =>
    layerId ? state.appliedByLayer[layerId] : undefined,
  );
  const applyToLayer = useColorStyleStore((state) => state.applyToLayer);
  const updateColorStyle = useColorStyleStore((state) => state.updateColorStyle);
  const createColorStyle = useColorStyleStore((state) => state.createColorStyle);

  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [editor, setEditor] = useState<EditorState>(null);
  const [draft, setDraft] = useState<StyleDraft>({
    name: '',
    color: '#000000',
    opacity: 100,
    colorMode: 'solid',
    gradient: DEFAULT_GRADIENT,
  });
  const [showFade, setShowFade] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pickerTriggerRef = useRef<HTMLElement | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const visibleGroups = useMemo(() => {
    if (!isSearching) return groups;
    return groups
      .map((group) => ({
        ...group,
        styles: group.styles.filter((style) => style.name.toLowerCase().includes(normalizedQuery)),
      }))
      .filter((group) => group.styles.length > 0);
  }, [groups, isSearching, normalizedQuery]);

  const updateFade = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setShowFade(false);
      return;
    }
    const max = el.scrollHeight - el.clientHeight;
    setShowFade(max > 1 && el.scrollTop < max - 1);
  }, []);

  useEffect(() => {
    updateFade();
    const timer = setTimeout(updateFade, 220);
    return () => clearTimeout(timer);
  }, [updateFade]);

  const buildDraft = (): StyleDraft => {
    const defaults = createDefaults();
    return {
      name: defaults.name,
      color: defaults.color,
      opacity: defaults.opacity,
      colorMode: defaults.colorMode ?? 'solid',
      gradient: defaults.gradient ?? {
        start: { color: defaults.color, opacity: defaults.opacity },
        end: { color: '#ffffff', opacity: 100 },
      },
    };
  };

  const handleApply = (style: ColorStyle) => {
    if (layerId) applyToLayer(layerId, style.id);
    if (style.colorMode === 'gradient' && style.gradient) {
      onApplyColor(style.gradient.start.color, style.gradient.start.opacity, style.gradient);
    } else {
      onApplyColor(style.color, style.opacity);
    }
    onClose();
  };

  const openCreate = (groupId: string, el: HTMLElement) => {
    pickerTriggerRef.current = el;
    setDraft(buildDraft());
    setEditor({ mode: 'create', groupId });
  };

  const openEdit = (style: ColorStyle, el: HTMLElement) => {
    pickerTriggerRef.current = el;
    setEditor({ mode: 'edit', styleId: style.id });
  };

  const editingStyle = editor?.mode === 'edit' ? findColorStyle(groups, editor.styleId) : null;

  const pickerColor = editor?.mode === 'edit' ? (editingStyle?.color ?? '#000000') : draft.color;
  const pickerOpacity = editor?.mode === 'edit' ? (editingStyle?.opacity ?? 100) : draft.opacity;
  const pickerColorMode =
    editor?.mode === 'edit' ? (editingStyle?.colorMode ?? 'solid') : draft.colorMode;
  const pickerGradientStart =
    editor?.mode === 'edit'
      ? (editingStyle?.gradient?.start ?? DEFAULT_GRADIENT.start)
      : draft.gradient.start;
  const pickerGradientEnd =
    editor?.mode === 'edit'
      ? (editingStyle?.gradient?.end ?? DEFAULT_GRADIENT.end)
      : draft.gradient.end;

  const handlePickerColorChange = (color: string) => {
    if (editor?.mode === 'edit') {
      updateColorStyle(editor.styleId, { color });
      onStyleEdited?.(editor.styleId, {
        color,
        opacity: editingStyle?.opacity ?? 100,
        colorMode: editingStyle?.colorMode ?? 'solid',
        gradient: editingStyle?.gradient,
      });
    } else {
      setDraft((prev) => ({ ...prev, color }));
    }
  };

  const handlePickerOpacityChange = (opacity: number) => {
    if (editor?.mode === 'edit') {
      updateColorStyle(editor.styleId, { opacity });
      onStyleEdited?.(editor.styleId, {
        color: editingStyle?.color ?? '#000000',
        opacity,
        colorMode: editingStyle?.colorMode ?? 'solid',
        gradient: editingStyle?.gradient,
      });
    } else {
      setDraft((prev) => ({ ...prev, opacity }));
    }
  };

  const handlePickerGradientChange = (gradient: GradientData) => {
    if (editor?.mode === 'edit') {
      updateColorStyle(editor.styleId, {
        gradient,
        color: gradient.start.color,
        opacity: gradient.start.opacity,
      });
      onStyleEdited?.(editor.styleId, {
        color: gradient.start.color,
        opacity: gradient.start.opacity,
        colorMode: 'gradient',
        gradient,
      });
    } else {
      setDraft((prev) => ({ ...prev, gradient }));
    }
  };

  const handlePickerModeChange = (colorMode: 'solid' | 'gradient') => {
    if (editor?.mode === 'edit') {
      updateColorStyle(editor.styleId, { colorMode });
      onStyleEdited?.(editor.styleId, {
        color: editingStyle?.color ?? '#000000',
        opacity: editingStyle?.opacity ?? 100,
        colorMode,
        gradient: editingStyle?.gradient,
      });
    } else {
      setDraft((prev) => ({ ...prev, colorMode }));
    }
  };

  const handlePickerClose = () => {
    if (editor?.mode === 'create') {
      const isGradient = draft.colorMode === 'gradient';
      const name = draft.name.trim() || (isGradient ? 'Gradient' : draft.color.toUpperCase());
      createColorStyle(editor.groupId, {
        name,
        color: isGradient ? draft.gradient.start.color : draft.color,
        opacity: isGradient ? draft.gradient.start.opacity : draft.opacity,
        colorMode: draft.colorMode,
        gradient: isGradient ? draft.gradient : undefined,
      });
    }
    setEditor(null);
  };

  const toggleCollapsed = (groupId: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const isEmpty = groups.every((group) => group.styles.length === 0);

  const colorNameField = (
    <TextField
      aria-label='Color name'
      size='xs'
      value={editor?.mode === 'edit' ? (editingStyle?.name ?? '') : draft.name}
      onChange={(name) => {
        if (editor?.mode === 'edit') {
          updateColorStyle(editor.styleId, { name });
        } else {
          setDraft((prev) => ({ ...prev, name }));
        }
      }}
      placeholder='Color Name'
    />
  );

  return (
    <div data-panel className='flex height-461 panel-width-260 flex-col'>
      <div className='flex items-center gap-4 px-4 pt-5'>
        <p className='t12-semibold flex-1 truncate text-(--content-neutral-medium)'>Color Style</p>
        <IconButton
          size='24'
          icon={<X className='text-(--content-neutral-medium)' size={16} />}
          onPress={onClose}
          aria-label='Close'
          className='rounded-lg!'
        />
      </div>

      <div className='px-4 pb-2.5 pt-3'>
        <SearchField
          aria-label='Search color styles'
          value={query}
          onChange={setQuery}
          placeholder='Search'
        />
      </div>

      <div className='relative min-h-0 flex-1'>
        <div
          ref={scrollRef}
          onScroll={updateFade}
          className='flex h-full flex-col gap-1 overflow-y-auto pb-4 pl-4 pr-4 rounded-b-xl'
        >
          {isEmpty ? (
            <div className='flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center'>
              <p className='t12-medium text-(--content-neutral-medium)'>No color styles yet</p>
              <Button
                type='button'
                onPress={() => {
                  const groupId = groups[0]?.id;
                  if (groupId) {
                    setDraft(buildDraft());
                    setEditor({ mode: 'create', groupId });
                  }
                }}
                className='t12-semibold cursor-pointer rounded-lg bg-(--background-neutral-light) px-3 py-2 text-(--content-neutral-strong) outline-none transition-colors hover:bg-(--background-neutral-medium)'
              >
                Add style
              </Button>
            </div>
          ) : visibleGroups.length === 0 ? (
            <p className='t12-medium py-8 text-center text-(--content-neutral-medium)'>
              No results
            </p>
          ) : (
            visibleGroups.map((group) => {
              const isCollapsed = !isSearching && collapsed.has(group.id);
              return (
                <div key={group.id} className='flex flex-col pb-2'>
                  <div className='flex items-center gap-3 rounded-lg py-1 pr-1 mr-0.5'>
                    <p className='t12-semibold flex-1 truncate text-(--content-neutral-strong)'>
                      {group.name}
                    </p>
                    <button
                      type='button'
                      aria-label={isCollapsed ? `Expand ${group.name}` : `Collapse ${group.name}`}
                      onClick={() => toggleCollapsed(group.id)}
                      className='flex size-6 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong)'
                    >
                      {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                    </button>
                  </div>

                  <Collapsible collapsed={isCollapsed} className='mr-0.5'>
                    <div className='flex flex-wrap content-center items-center gap-2 pt-1'>
                      {group.styles.map((style) => (
                        <ColorSwatch
                          key={style.id}
                          style={style}
                          selected={style.id === appliedStyleId}
                          onApply={() => handleApply(style)}
                          onEdit={(el) => openEdit(style, el)}
                        />
                      ))}
                      {!isSearching ? (
                        <AddColorStyle onCreate={(el) => openCreate(group.id, el)} />
                      ) : null}
                    </div>
                  </Collapsible>
                </div>
              );
            })
          )}
        </div>
        <div
          className={`rounded-b-xl pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-(--background-common-surface) to-transparent transition-opacity duration-200 ${
            showFade ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      <ColorPickerPopover
        isOpen={editor != null}
        triggerRef={pickerTriggerRef}
        topContent={editor != null ? colorNameField : null}
        color={pickerColor}
        opacity={pickerOpacity}
        initialMode={pickerColorMode}
        gradientStart={pickerGradientStart}
        gradientEnd={pickerGradientEnd}
        onColorChange={handlePickerColorChange}
        onOpacityChange={handlePickerOpacityChange}
        onGradientChange={handlePickerGradientChange}
        onModeChange={handlePickerModeChange}
        onClose={handlePickerClose}
      />
    </div>
  );
}
