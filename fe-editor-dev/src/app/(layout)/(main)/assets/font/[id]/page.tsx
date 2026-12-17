import FontDetailView from '@/views/font/FontDetailView';

interface FontDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function FontDetailPage({ params }: FontDetailPageProps) {
  const { id } = await params;
  return <FontDetailView folderId={id} />;
}
