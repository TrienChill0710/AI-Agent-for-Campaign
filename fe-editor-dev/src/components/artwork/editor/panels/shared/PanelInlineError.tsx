import type React from 'react';

/** Inline failure line under a section's field (shared by every panel failure path). */
export default function PanelInlineError({
  message,
}: {
  message: string | null;
}): React.ReactElement | null {
  return message ? (
    <p role='alert' className='t10-regular text-(--content-danger-default)'>
      {message}
    </p>
  ) : null;
}
