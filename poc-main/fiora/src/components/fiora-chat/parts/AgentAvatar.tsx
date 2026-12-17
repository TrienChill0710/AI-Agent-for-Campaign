export interface AgentCharacter {
  id: string;
  name: string;
  src: string;
}

/**
 * Fiora/Agent avatar characters (Figma node 18758:25733).
 * Figma has 4 distinct characters; the brief asks for 5 (5th still missing).
 */
export const AGENT_CHARACTERS: AgentCharacter[] = [
  { id: 'fiora', name: 'Fiora', src: '/fiora/avatars/fiora.svg' },
  { id: 'designer', name: 'Designer', src: '/fiora/avatars/designer.svg' },
  { id: 'wild', name: 'Wild', src: '/fiora/avatars/wild.svg' },
  { id: 'long-hair', name: 'Long hair', src: '/fiora/avatars/long-hair.svg' },
];

export function AgentAvatar({
  character,
  size = 28,
}: {
  character: AgentCharacter;
  size?: number;
}) {
  return (
    // biome-ignore lint/performance/noImgElement: tiny static SVG
    <img src={character.src} alt='' width={size} height={size} draggable={false} />
  );
}
