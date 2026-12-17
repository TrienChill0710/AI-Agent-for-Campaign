import type { Metadata } from 'next';
import ArtworkView from '@/views/artwork/ArtworkView';

interface PageProps {
  params: Promise<{ folderId: string }>;
}

export const metadata: Metadata = {
  title: 'Artwork Folder',
  description: 'Artwork folder management',
};

export default async function ArtworkFolderPage({ params }: PageProps) {
  const { folderId } = await params;
  return <ArtworkView folderId={folderId} />;
}
