import type React from 'react';

export function showTitleWhenTruncated(event: React.MouseEvent<HTMLElement>): void {
  const element = event.currentTarget;
  element.title = element.scrollWidth > element.clientWidth ? (element.textContent ?? '') : '';
}
