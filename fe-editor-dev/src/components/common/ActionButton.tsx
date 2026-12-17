interface ActionButtonProps {
  icon?: React.ReactNode;
  text: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: 'primary' | 'secondary' | 'outline';
  iconPosition?: 'left' | 'right';
  className?: string;
}

export const ActionButton = ({
  icon,
  text,
  onClick,
  variant = 'secondary',
  iconPosition = 'left',
  className = '',
}: ActionButtonProps) => {
  const baseStyles =
    'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors duration-200';

  const variantStyles = {
    primary: 'bg-(--content-primary-default) text-white hover:bg-(--background-primary-hover)',
    secondary:
      'bg-(--background-neutral-medium) text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
    outline:
      'border-2 border-(--border-neutral-light) text-(--content-neutral-strong) hover:border-(--border-neutral-default) hover:bg-(--background-neutral-light)',
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onClick?.(e);
  };

  return (
    <button
      type='button'
      onClick={handleClick}
      className={`${baseStyles} ${variantStyles[variant]} ${className} cursor-pointer`}
    >
      {iconPosition === 'left' && icon}
      <span
        className='
      '
      >
        {text}
      </span>

      {iconPosition === 'right' && icon}
    </button>
  );
};
