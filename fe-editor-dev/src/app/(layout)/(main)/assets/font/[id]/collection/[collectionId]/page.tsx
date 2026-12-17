import FontCollectionDetailView from '@/views/font/FontCollectionDetailView';

interface FontCollectionDetailPageProps {
  params: Promise<{ id: string; collectionId: string }>;
}

export default async function FontCollectionDetailPage({ params }: FontCollectionDetailPageProps) {
  const { id, collectionId } = await params;
  return <FontCollectionDetailView folderId={id} collectionId={collectionId} />;
}
