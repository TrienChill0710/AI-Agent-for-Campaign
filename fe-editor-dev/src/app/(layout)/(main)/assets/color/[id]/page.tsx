import ColorDetailView from '@/views/color/ColorDetailView';

interface ColorDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ColorDetailPage({ params }: ColorDetailPageProps) {
  const { id } = await params;
  return <ColorDetailView folderId={id} />;
}
