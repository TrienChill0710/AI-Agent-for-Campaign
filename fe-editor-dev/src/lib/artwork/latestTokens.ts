export type LatestTicket = {
  isLatest: () => boolean;
  finish: () => void;
};

export function createLatestTokens(): (key: string) => LatestTicket {
  const tokens = new Map<string, number>();
  let issued = 0;
  return (key) => {
    issued += 1;
    const token = issued;
    tokens.set(key, token);
    const isLatest = () => tokens.get(key) === token;
    return {
      isLatest,
      finish: () => {
        if (isLatest()) tokens.delete(key);
      },
    };
  };
}
