import type { Metadata } from 'next';
import ArtworkEditorLoader from '@/views/artwork/ArtworkEditorLoader';

export const metadata: Metadata = {
  title: 'Editor - Artwork',
  description: 'Artwork Editor Page',
};

export default function ArtworkEditorPage() {
  return <ArtworkEditorLoader />;
}
