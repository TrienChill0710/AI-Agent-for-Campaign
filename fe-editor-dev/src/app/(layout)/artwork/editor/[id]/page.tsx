import type { Metadata } from 'next';
import ArtworkEditorLoader from '@/views/artwork/ArtworkEditorLoader';

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Editor - Artwork',
  description: 'Artwork Editor Page',
};

export default async function ArtworkEditorByIdPage({ params }: PageProps) {
  const { id } = await params;
  return <ArtworkEditorLoader artworkId={id} />;
}
