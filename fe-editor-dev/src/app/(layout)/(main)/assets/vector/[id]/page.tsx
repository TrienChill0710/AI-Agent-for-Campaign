import VectorDetailView from '@/views/vector/VectorDetailView';

interface VectorDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function VectorDetailPage({ params }: VectorDetailPageProps) {
  const { id } = await params;
  return <VectorDetailView folderId={id} />;
}
