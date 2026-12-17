import VectorCollectionDetailView from '@/views/vector/VectorCollectionDetailView';

interface VectorCollectionDetailPageProps {
  params: Promise<{ id: string; collectionId: string }>;
}

export default async function VectorCollectionDetailPage({
  params,
}: VectorCollectionDetailPageProps) {
  const { id, collectionId } = await params;
  return <VectorCollectionDetailView folderId={id} collectionId={collectionId} />;
}
