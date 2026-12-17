import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import SystemShowcaseShell from '@/views/system/SystemShowcaseShell';

export const metadata: Metadata = {
  title: 'System Components',
  description: 'Showcase of the MakeIt design system components',
};

export default function SystemLayout({ children }: { readonly children: ReactNode }) {
  return <SystemShowcaseShell>{children}</SystemShowcaseShell>;
}
