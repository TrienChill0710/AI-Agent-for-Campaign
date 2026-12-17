'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function InfoBubble({
  children,
  text,
  width = 200,
  placement = 'left',
}: {
  children: React.ReactNode;
  text: string;
  width?: number;
  placement?: 'left' | 'top';
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const rect = triggerRef.current?.getBoundingClientRect();

  const isLeft = placement === 'left';

  return (
    <span
      ref={triggerRef}
      className='flex'
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      {open &&
        rect &&
        createPortal(
          <div
            className='fixed z-100 flex items-center'
            style={
              isLeft
                ? {
                    right: window.innerWidth - rect.left + 8,
                    top: rect.top + rect.height / 2,
                    transform: 'translateY(-50%)',
                    filter:
                      'drop-shadow(0px 1px 4px rgba(0,0,0,0.1)) drop-shadow(0px 0px 24px rgba(0,0,0,0.1))',
                  }
                : {
                    left: rect.left + rect.width / 2,
                    bottom: window.innerHeight - rect.top + 8,
                    transform: 'translateX(-50%)',
                    flexDirection: 'column',
                    filter:
                      'drop-shadow(0px 1px 4px rgba(0,0,0,0.1)) drop-shadow(0px 0px 24px rgba(0,0,0,0.1))',
                  }
            }
          >
            <div className='rounded-2xl bg-white p-3' style={{ width }}>
              <p className='text-xs text-(--content-neutral-medium) leading-4'>{text}</p>
            </div>
            {!isLeft && (
              <div className='h-0 w-0 border-x-8 border-t-8 border-x-transparent border-t-white' />
            )}
            {isLeft && (
              <div className='h-0 w-0 border-y-8 border-l-8 border-y-transparent border-l-white' />
            )}
          </div>,
          document.body,
        )}
    </span>
  );
}

export default InfoBubble;
