import type { Metadata } from 'next';
import ArtworkView from '@/views/artwork/ArtworkView';

export const metadata: Metadata = {
  title: 'Artwork',
  description: 'Artwork management',
};

export default function ArtworkPage() {
  return <ArtworkView />;
}
