const holds = new Set<symbol>();

export function isAutoCommitHeld(): boolean {
  return holds.size > 0;
}

export function holdAutoCommit(): () => void {
  const hold = Symbol('autoCommitHold');
  holds.add(hold);
  return () => {
    holds.delete(hold);
  };
}

export function releaseAutoCommitHolds(): void {
  holds.clear();
}
