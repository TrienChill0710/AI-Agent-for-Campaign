import LibraryDetailView from '@/views/library/LibraryDetailView';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LibraryDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <LibraryDetailView libraryId={id} />;
}
