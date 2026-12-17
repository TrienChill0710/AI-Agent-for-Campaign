'use client';

import Link from 'next/link';
import {
  createContext,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useRef,
} from 'react';
import CardRenameField, { type CardRenameFieldStyle } from '@/components/library/CardRenameField';
import CardSelectCheckbox from '@/components/library/CardSelectCheckbox';

export interface CardSelection {
  isChecked: boolean;
  onCheckedChange: (next: boolean, isRange?: boolean) => void;
  isSelectionMode: boolean;
}

interface AssetCardContextValue {
  name: string;
  href?: string;
  onPress?: () => void;
  selection?: CardSelection;
}

const AssetCardContext = createContext<AssetCardContextValue | null>(null);

function useAssetCard() {
  const card = useContext(AssetCardContext);
  if (!card) throw new Error('AssetCard parts must be rendered inside an AssetCard.');
  return card;
}

/**
 * A grid mixing folders, collections and items gives every card's picture the collection
 * card's height: (column - 24px) × 359/401. CSS works it out from the column, so the cards
 * reach their size in the same layout as the grid and useGridFlip can move them.
 */
export const AssetCardUniformMedia = createContext(false);

const UNIFORM_CARD = 'w-full has-data-uniform-square:w-[calc((100%-24px)*359/401+24px)]';

const PRIMARY = '[data-card-primary]';
const NESTED_CONTROL = 'a, button, input, textarea, select, [role="menuitem"]';

interface AssetCardProps {
  name: string;
  href?: string;
  onPress?: () => void;
  selection?: CardSelection;
  isHighlighted?: boolean;
  shape?: 'tile' | 'folder';
  isBusy?: boolean;
  isFlashing?: boolean;
  scrollOnFlash?: boolean;
  /** Makes the card a target for files dragged over the grid, uploading into this collection. */
  dropCollectionId?: number;
  onDoubleClick?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export default function AssetCard({
  name,
  href,
  onPress,
  selection,
  isHighlighted = false,
  shape = 'tile',
  isBusy = false,
  isFlashing = false,
  scrollOnFlash = false,
  dropCollectionId,
  onDoubleClick,
  className = '',
  ref,
  children,
}: AssetCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const isUniform = useContext(AssetCardUniformMedia);
  const setRefs = (node: HTMLDivElement | null) => {
    cardRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  useEffect(() => {
    if (isFlashing && scrollOnFlash) {
      cardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }
  }, [isFlashing, scrollOnFlash]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const card = event.currentTarget;
    const target = event.target as HTMLElement;
    if (!card.contains(target)) return;

    const primary = card.querySelector<HTMLElement>(PRIMARY);
    if (primary?.contains(target) || target.closest(NESTED_CONTROL)) return;

    if (selection?.isSelectionMode) {
      selection.onCheckedChange(!selection.isChecked, event.shiftKey);
      return;
    }
    primary?.click();
  };

  return (
    <AssetCardContext value={{ name, href, onPress, selection }}>
      <div
        ref={setRefs}
        onClick={handleClick}
        onMouseDown={(event) => {
          if (event.shiftKey && selection?.isSelectionMode) event.preventDefault();
        }}
        onDoubleClick={onDoubleClick}
        data-drop-collection={dropCollectionId}
        data-drop-name={dropCollectionId === undefined ? undefined : name}
        className={`group flex cursor-pointer flex-col gap-3 p-3 transition-colors hover:bg-(--background-neutral-light) data-drop-over:bg-(--background-neutral-light) ${
          shape === 'folder' ? 'rounded-3xl' : 'rounded-2xl'
        } ${isHighlighted ? 'bg-(--background-neutral-light)' : ''} ${
          isBusy ? 'pointer-events-none opacity-50' : ''
        } ${isFlashing ? 'animate-pulse' : ''} ${isUniform ? `${UNIFORM_CARD} has-data-uniform-square:mx-auto` : ''} ${className}`}
      >
        {children}
      </div>
    </AssetCardContext>
  );
}

export const ASPECT = {
  folder: 'aspect-202/179',
  library: 'aspect-200/179',
  collection: 'aspect-401/359',
  square: 'aspect-square',
  project: 'aspect-215/165',
} as const;

interface AssetCardMediaProps {
  aspect: keyof typeof ASPECT;
  isFramed?: boolean;
  isSelected?: boolean;
  className?: string;
  onPress?: () => void;
  children: ReactNode;
}

export function AssetCardMedia({
  aspect,
  isFramed = aspect !== 'folder',
  isSelected = false,
  className = '',
  onPress,
  children,
}: AssetCardMediaProps) {
  const { name, selection } = useAssetCard();

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!onPress || selection?.isSelectionMode) return;
    if ((event.target as HTMLElement).closest(NESTED_CONTROL)) return;
    event.stopPropagation();
    onPress();
  };
  const frame = !isFramed
    ? ''
    : `overflow-hidden rounded-2xl inset-ring-1 inset-ring-(--border-neutral-light) ${
        isSelected ? 'outline-2 outline-(--border-primary-default)' : ''
      }`;

  const isUniform = useContext(AssetCardUniformMedia);
  const asCollectionWidth = isUniform && aspect === 'library';

  const media = (
    <div
      onClick={onPress && handleClick}
      data-uniform-square={isUniform && aspect === 'square' ? '' : undefined}
      className={`relative w-full ${ASPECT[aspect]} ${frame} ${className}`}
    >
      {children}
      {selection && (
        <CardSelectCheckbox
          isSelected={selection.isChecked}
          onChange={selection.onCheckedChange}
          label={name}
        />
      )}
    </div>
  );

  return asCollectionWidth ? (
    <div className={`flex w-full items-end ${ASPECT.collection}`}>{media}</div>
  ) : (
    media
  );
}

const TITLE = 'block w-fit max-w-full min-w-0 truncate transition-colors';
const TITLE_WRAPPED = 'line-clamp-2 w-fit max-w-full min-w-0 break-words transition-colors';
const TITLE_FOCUS =
  'rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)';

export interface AssetCardTypography {
  title?: string;
  subtitle?: string;
  gap?: string;
}

const DEFAULT_TYPOGRAPHY: Required<AssetCardTypography> = {
  title: 't14-medium',
  subtitle: 't12-medium',
  gap: 'gap-0.5',
};

function AssetCardTitle({
  isActive,
  font,
  isWrapped,
}: {
  isActive: boolean;
  font: string;
  isWrapped: boolean;
}) {
  const { name, href, onPress, selection } = useAssetCard();
  const isSelecting = selection?.isSelectionMode ?? false;
  const toggle = (isRange: boolean) => selection?.onCheckedChange(!selection.isChecked, isRange);
  const tone = isActive ? 'text-(--content-primary-default)' : 'text-(--content-neutral-strong)';
  const title = isWrapped ? TITLE_WRAPPED : TITLE;

  if (href) {
    return (
      <Link
        href={href}
        prefetch={false}
        data-card-primary
        className={`${title} ${font} ${tone} ${TITLE_FOCUS}`}
        onClick={(event) => {
          if (!isSelecting) return;
          event.preventDefault();
          toggle(event.shiftKey);
        }}
      >
        {name}
      </Link>
    );
  }

  if (onPress) {
    return (
      <button
        type='button'
        data-card-primary
        onClick={(event) => (isSelecting ? toggle(event.shiftKey) : onPress())}
        className={`${title} ${font} ${tone} ${TITLE_FOCUS} cursor-pointer text-left`}
      >
        {name}
      </button>
    );
  }

  return <p className={`${title} ${font} ${tone}`}>{name}</p>;
}

interface CardRename {
  isEditing: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
  maxLength?: number;
  isSaving?: boolean;
  emptyMessage?: string;
  field?: CardRenameFieldStyle;
}

interface AssetCardFooterProps {
  subtitle?: ReactNode;
  menu?: ReactNode;
  rename?: CardRename;
  isActive?: boolean;
  typography?: AssetCardTypography;
  titleLines?: 1 | 2;
}

export function AssetCardFooter({
  subtitle,
  menu,
  rename,
  isActive = false,
  typography,
  titleLines = 1,
}: AssetCardFooterProps) {
  const { name } = useAssetCard();
  const fonts = { ...DEFAULT_TYPOGRAPHY, ...typography };
  const isWrapped = titleLines === 2;
  const isUniform = useContext(AssetCardUniformMedia);

  if (rename?.isEditing) {
    return (
      <CardRenameField
        initialName={name}
        onSave={rename.onSave}
        onCancel={rename.onCancel}
        maxLength={rename.maxLength}
        isSaving={rename.isSaving}
        emptyMessage={rename.emptyMessage}
        {...rename.field}
      />
    );
  }

  return (
    <div
      className={`relative flex ${
        isWrapped
          ? 'items-start'
          : isUniform
            ? 'h-10 w-0 min-w-full items-start'
            : 'h-10 items-center'
      }`}
    >
      <div
        className={`flex min-w-0 flex-1 flex-col ${isWrapped ? 'gap-1' : fonts.gap} ${
          menu
            ? 'group-hover:pr-11 group-has-data-focus-visible:pr-11 group-has-[[aria-expanded=true]]:pr-11'
            : ''
        }`}
      >
        <AssetCardTitle isActive={isActive} font={fonts.title} isWrapped={isWrapped} />
        {subtitle && (
          <p className={`w-fit max-w-full ${fonts.subtitle} text-(--content-neutral-medium)`}>
            {subtitle}
          </p>
        )}
      </div>
      {menu && <div className={`absolute right-0 ${isWrapped ? 'top-0' : ''}`}>{menu}</div>}
    </div>
  );
}
