import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  isActive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  rounded?: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    { children, isActive = false, size = 'md', rounded = 'rounded-full', className = '', ...props },
    ref,
  ) => {
    const sizeClasses = {
      sm: 'p-1',
      md: 'p-2',
      lg: 'p-2.5',
    };

    return (
      <button
        ref={ref}
        className={`flex items-center justify-center ${rounded} transition-colors cursor-pointer ${sizeClasses[size]} ${isActive ? 'bg-(--background-primary-subtle) text-(--content-primary-default)' : 'text-(--content-neutral-strong) hover:bg-(--background-neutral-light) hover:text-(--content-primary-default)'} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  },
);

IconButton.displayName = 'IconButton';
