import CollectionDetailView from '@/views/library/CollectionDetailView';

interface PageProps {
  params: Promise<{ id: string; collectionId: string }>;
}

export default async function CollectionDetailPage({ params }: PageProps) {
  const { id, collectionId } = await params;
  return <CollectionDetailView libraryId={id} collectionId={collectionId} />;
}
