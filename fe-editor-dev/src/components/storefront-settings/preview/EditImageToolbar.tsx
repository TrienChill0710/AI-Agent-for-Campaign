'use client';

import type { ComponentType, SVGProps } from 'react';
import { EditImageAction } from '@/enums/storefront-settings.enum';
import ArrowDownIcon from '@/assets/icons/arrow-down.svg';
import ArrowLeftIcon from '@/assets/icons/arrow-left.svg';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import ArrowUpIcon from '@/assets/icons/arrow-up.svg';
import CheckIcon from '@/assets/icons/check-20.svg';
import ImageUpIcon from '@/assets/icons/image-up.svg';
import RotateCcwIcon from '@/assets/icons/rotate-ccw.svg';
import RotateCwIcon from '@/assets/icons/rotate-cw.svg';
import ZoomInIcon from '@/assets/icons/zoom-in.svg';
import ZoomOutIcon from '@/assets/icons/zoom-out.svg';
import styles from '@/styles/storefront-settings/edit-image-toolbar.module.css';
import EditImageToolButton from './EditImageToolButton';

const REPLACE_LABEL = 'Replace';
const SAVE_LABEL = 'Save';

/**
 * Which image tools the storefront offers, from the `Preview with upload
 * image` rows.
 *
 * Shared by the toolbar and the canvas gestures so the two cannot disagree —
 * a buyer must not be able to drag a transform whose buttons the merchant has
 * turned off.
 */
export interface EditImageTools {
  canMove: boolean;
  canZoom: boolean;
  canRotate: boolean;
}

interface ToolButton {
  action: EditImageAction;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  /** The setting this button belongs to. */
  tool: keyof EditImageTools;
}

/* Icons are the assets exported from the design, not look-alikes: the round
   buttons are the pan / zoom / rotate glyphs from Figma `336:68999` onward. */
const TOOL_BUTTONS: readonly ToolButton[] = [
  {
    action: EditImageAction.MOVE_LEFT,
    Icon: ArrowLeftIcon,
    label: 'Move image left',
    tool: 'canMove',
  },
  {
    action: EditImageAction.MOVE_RIGHT,
    Icon: ArrowRightIcon,
    label: 'Move image right',
    tool: 'canMove',
  },
  {
    action: EditImageAction.MOVE_DOWN,
    Icon: ArrowDownIcon,
    label: 'Move image down',
    tool: 'canMove',
  },
  {
    action: EditImageAction.MOVE_UP,
    Icon: ArrowUpIcon,
    label: 'Move image up',
    tool: 'canMove',
  },
  {
    action: EditImageAction.ZOOM_IN,
    Icon: ZoomInIcon,
    label: 'Zoom image in',
    tool: 'canZoom',
  },
  {
    action: EditImageAction.ZOOM_OUT,
    Icon: ZoomOutIcon,
    label: 'Zoom image out',
    tool: 'canZoom',
  },
  {
    action: EditImageAction.ROTATE_CCW,
    Icon: RotateCcwIcon,
    label: 'Rotate image left',
    tool: 'canRotate',
  },
  {
    action: EditImageAction.ROTATE_CW,
    Icon: RotateCwIcon,
    label: 'Rotate image right',
    tool: 'canRotate',
  },
];

export interface EditImageToolbarProps {
  /** `stepFactor` is 1 for a tap, and a fraction of that for each held repeat. */
  onAction: (action: EditImageAction, stepFactor: number) => void;
  onReplace: () => void;
  onSave: () => void;
  /** Buttons for a tool the storefront does not offer are not rendered. */
  tools: EditImageTools;
}

/**
 * Transform controls under the artwork being edited (Figma `179:97045`).
 *
 * A wrapping row of round icon buttons — pan, zoom and rotate — above a
 * centred Replace / Save pair. Every glyph is the SVG exported from the design
 * rather than a substitute from the icon library, so the toolbar matches the
 * Figma frame exactly.
 *
 * The design draws all eight, which is the state with every image tool on. A
 * tool the merchant has turned off drops its buttons rather than greying them:
 * the preview shows the storefront a buyer would actually get, and a buyer is
 * never offered a disabled control.
 */
export default function EditImageToolbar({
  onAction,
  onReplace,
  onSave,
  tools,
}: EditImageToolbarProps) {
  const buttons = TOOL_BUTTONS.filter(({ tool }) => tools[tool]);

  return (
    <div className={styles.toolbar}>
      {/* Dropped whole when no tool is on, so the row's own gap and padding do
          not leave a blank band above Replace / Save. */}
      {buttons.length > 0 && (
        <div className={styles.toolRow}>
          {buttons.map(({ action, Icon, label }) => (
            <EditImageToolButton
              key={action}
              action={action}
              Icon={Icon}
              label={label}
              onAction={onAction}
            />
          ))}
        </div>
      )}

      {/* Figma `179:97061`: Replace is outlined, Save is the filled dark CTA. */}
      <div className={styles.actionRow}>
        <button type='button' className={styles.replaceButton} onClick={onReplace}>
          <ImageUpIcon width={16} height={16} aria-hidden />
          {REPLACE_LABEL}
        </button>
        <button type='button' className={styles.saveButton} onClick={onSave}>
          <CheckIcon width={16} height={16} aria-hidden />
          {SAVE_LABEL}
        </button>
      </div>
    </div>
  );
}
