import type React from 'react';

interface ToolbarButtonProps {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconNode?: React.ReactNode;
  label?: string;
  onClick?: () => void;
  trailingIcon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  danger?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  iconSize?: number;
  active?: boolean;
  selected?: boolean;
}

export const ToolbarButton: React.FC<ToolbarButtonProps> = ({
  icon: Icon,
  iconNode,
  label,
  onClick,
  trailingIcon: TrailingIcon,
  danger = false,
  disabled = false,
  ariaLabel,
  iconSize = 20,
  active = false,
  selected = false,
}) => {
  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (disabled) return;
    onClick?.();
  };

  const iconOnly = !label;
  const contentColor = selected
    ? 'text-(--content-neutral-strong)'
    : 'text-(--content-neutral-medium)';
  const resolvedIconSize = iconOnly ? 20 : iconSize;

  return (
    <button
      type='button'
      onClick={handleClick}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      aria-pressed={selected || undefined}
      style={active ? { backgroundColor: '#FDEAF4' } : undefined}
      className={`flex cursor-pointer items-center rounded-xl transition-colors ${
        iconOnly ? 'h-9 w-9 justify-center' : 'gap-2 p-2'
      } ${selected ? 'bg-(--background-neutral-light)' : ''} ${danger ? 'hover:bg-(--background-neutral-light)' : 'hover:bg-(--background-neutral-light)'} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
    >
      {iconNode ??
        (Icon ? (
          <Icon className={contentColor} width={resolvedIconSize} height={resolvedIconSize} />
        ) : null)}
      {label ? (
        <span className={`text-nowrap text-xs leading-4 font-semibold ${contentColor}`}>
          {label}
        </span>
      ) : null}
      {TrailingIcon ? (
        <TrailingIcon className='text-(--content-neutral-medium)' width={16} height={16} />
      ) : null}
    </button>
  );
};
