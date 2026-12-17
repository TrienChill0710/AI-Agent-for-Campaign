import PaletteDetailView from '@/views/color/PaletteDetailView';

interface PaletteDetailPageProps {
  params: Promise<{ id: string; paletteId: string }>;
}

export default async function PaletteDetailPage({ params }: PaletteDetailPageProps) {
  const { id, paletteId } = await params;
  return <PaletteDetailView folderId={id} paletteId={paletteId} />;
}
