import PatternDetailView from '@/views/pattern/PatternDetailView';

interface PatternDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PatternDetailPage({ params }: PatternDetailPageProps) {
  const { id } = await params;
  return <PatternDetailView folderId={id} />;
}
