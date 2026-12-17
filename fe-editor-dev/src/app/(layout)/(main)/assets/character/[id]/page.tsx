import CharacterFolderView from '@/views/character/CharacterFolderView';

interface CharacterFolderPageProps {
  params: Promise<{ id: string }>;
}

export default async function CharacterFolderPage({ params }: CharacterFolderPageProps) {
  const { id } = await params;
  return <CharacterFolderView folderId={id} />;
}
