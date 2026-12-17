import PatternCollectionDetailView from '@/views/pattern/PatternCollectionDetailView';

interface PatternCollectionDetailPageProps {
  params: Promise<{ id: string; collectionId: string }>;
}

export default async function PatternCollectionDetailPage({
  params,
}: PatternCollectionDetailPageProps) {
  const { id, collectionId } = await params;
  return <PatternCollectionDetailView folderId={id} collectionId={collectionId} />;
}
