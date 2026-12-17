import type { Metadata } from 'next';
import MockupEditorLoader from '@/views/mockup/MockupEditorLoader';

export const metadata: Metadata = {
  title: 'Editor - Mockup',
  description: 'Mockup Editor Page',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function MockupEditorByIdPage({ params }: PageProps) {
  const { id } = await params;
  return <MockupEditorLoader mockupId={id} />;
}
