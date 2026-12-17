import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

interface EditorCanvasRootProps {
  children: ReactNode;
  className?: string;
}

interface EditorCanvasBodyProps extends HTMLAttributes<HTMLDivElement> {
  mode?: 'standard' | 'overlay';
}

export function EditorCanvasRoot({ children, className = '' }: EditorCanvasRootProps) {
  return <main className={`h-screen overflow-hidden ${className}`}>{children}</main>;
}

export const EditorCanvasBody = forwardRef<HTMLDivElement, EditorCanvasBodyProps>(
  ({ children, className = '', mode = 'standard', ...props }, ref) => {
    const baseClassName =
      mode === 'overlay' ? 'absolute inset-0 overflow-hidden' : 'relative flex flex-1 min-h-0';

    return (
      <div ref={ref} className={`${baseClassName} ${className}`} {...props}>
        {children}
      </div>
    );
  },
);

EditorCanvasBody.displayName = 'EditorCanvasBody';
