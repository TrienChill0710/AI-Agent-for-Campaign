'use client';

import { Hand, MousePointer, Redo2, Undo2, type LucideIcon } from 'lucide-react';
import type React from 'react';
import { memo } from 'react';
import { Focusable } from 'react-aria-components';
import { ZoomControl } from '@/components/common/ZoomControl';
import HelpMenu from '@/components/artwork/editor/toolbars/canvas/HelpMenu';
import Tooltip from '@/components/system/Tooltip/Tooltip';

type CanvasTool = 'select' | 'hand' | 'help';

type ToolButtonConfig = {
  tool: 'select' | 'hand';
  title: string;
  icon: LucideIcon;
};

const TOOL_BUTTONS: ToolButtonConfig[] = [
  { tool: 'select', title: 'Select (V)', icon: MousePointer },
  { tool: 'hand', title: 'Hand tool (H)', icon: Hand },
];

const historyButtonClass =
  'flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light) disabled:cursor-not-allowed disabled:opacity-50';

const TOOLTIP_OFFSET = 16;

function ToolbarTooltip({
  content,
  children,
}: {
  content: string;
  children: React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>, 'button'>;
}): React.ReactElement {
  return (
    <Tooltip content={content} placement='top' offset={TOOLTIP_OFFSET}>
      <Focusable>{children}</Focusable>
    </Tooltip>
  );
}

const dividerClass = 'h-4 w-px shrink-0 bg-(--border-neutral-light)';

type CanvasToolbarProps = {
  activeTool: CanvasTool;
  canUndo: boolean;
  canRedo: boolean;
  className?: string;
  hideToolButtons?: boolean;
  onSelectTool: (tool: 'select' | 'hand') => void;
  onUndo: () => void;
  onRedo: () => void;
  zoomPercent: number;
  onZoomChange: (level: number) => void;
  onZoomToFit: () => void;
};

function CanvasToolbarView({
  activeTool,
  canUndo,
  canRedo,
  className,
  hideToolButtons = false,
  onSelectTool,
  onUndo,
  onRedo,
  zoomPercent,
  onZoomChange,
  onZoomToFit,
}: CanvasToolbarProps): React.ReactElement {
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-2 shadow-(--effect-elevation-bottom-100) ${className ?? ''}`.trim()} // design-allow-arbitrary: elevation token
    >
      {!hideToolButtons && (
        <>
          {TOOL_BUTTONS.map(({ tool, title, icon: Icon }) => (
            <ToolbarTooltip key={tool} content={title}>
              <button
                type='button'
                aria-label={title}
                onClick={() => onSelectTool(tool)}
                className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-xl transition-colors ${
                  activeTool === tool
                    ? 'bg-(--background-primary-subtle) text-(--content-primary-default)'
                    : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
                }`}
              >
                <Icon size={16} />
              </button>
            </ToolbarTooltip>
          ))}

          <div className={dividerClass} />
        </>
      )}

      <ToolbarTooltip content='Undo (⌘Z)'>
        <button
          type='button'
          aria-label='Undo (⌘Z)'
          onClick={onUndo}
          disabled={!canUndo}
          className={historyButtonClass}
        >
          <Undo2 size={16} />
        </button>
      </ToolbarTooltip>
      <ToolbarTooltip content='Redo (⌘⇧Z)'>
        <button
          type='button'
          aria-label='Redo (⌘⇧Z)'
          onClick={onRedo}
          disabled={!canRedo}
          className={historyButtonClass}
        >
          <Redo2 size={16} />
        </button>
      </ToolbarTooltip>

      <div className={dividerClass} />

      <ZoomControl
        zoomPercent={zoomPercent}
        onZoomChange={onZoomChange}
        onZoomToFit={onZoomToFit}
      />

      <div className={dividerClass} />

      <HelpMenu />
    </div>
  );
}

// The artwork editor view re-renders on every layer edit; the toolbar only on its props.
export const CanvasToolbar = memo(CanvasToolbarView);
