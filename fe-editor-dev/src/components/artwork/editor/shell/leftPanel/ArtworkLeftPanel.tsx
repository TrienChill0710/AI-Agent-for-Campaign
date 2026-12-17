'use client';

import type React from 'react';
import { Fragment, memo } from 'react';
import { ARTWORK_TOOL_GROUPS } from '@/constants/artworkEditor.constants';
function ArtworkLeftPanel({
  activeToolLabel,
  onToolSelect,
}: {
  activeToolLabel?: string | null;
  onToolSelect?: (label: string) => void;
}): React.ReactElement {
  return (
    <aside className='absolute left-4 top-20 z-20 w-17.5' data-panel>
      <div className='flex w-17.5 flex-col items-center justify-center gap-3 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) px-1 py-2'>
        {ARTWORK_TOOL_GROUPS.map((group, groupIndex) => (
          <Fragment key={`group-${groupIndex}`}>
            <div className='flex flex-col items-center gap-4'>
              {group.map(({ label, icon: Icon }) => {
                const isActive = activeToolLabel === label;

                return (
                  <button
                    key={label}
                    type='button'
                    aria-label={label}
                    title={label}
                    aria-pressed={isActive}
                    onClick={() => onToolSelect?.(label)}
                    className={`flex w-15.5 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2 ${
                      isActive
                        ? 'bg-(--background-primary-subtle) text-(--content-primary-default)'
                        : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.8} />
                    <span className='t10-medium w-full text-center'>{label}</span>
                  </button>
                );
              })}
            </div>
            {groupIndex < ARTWORK_TOOL_GROUPS.length - 1 && (
              <hr className='h-px w-full border-0 bg-(--background-neutral-medium)' />
            )}
          </Fragment>
        ))}
      </div>
    </aside>
  );
}

// The editor view re-renders on every layer edit; this part does not depend on the layers.
export default memo(ArtworkLeftPanel);
