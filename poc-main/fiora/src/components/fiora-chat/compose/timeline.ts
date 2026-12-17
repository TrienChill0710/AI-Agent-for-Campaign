/** A user message's time divider: when a new session starts. */
export const AWAY_MS = 30 * 60_000;

export function needsTimeDivider({
  at,
  previousUserAt,
  lastAnswerAt,
  followUp,
}: {
  at: Date;
  /** The previous user message, if any. */
  previousUserAt?: Date;
  /** When the AI finished the previous turn (its run time doesn't count). */
  lastAnswerAt?: Date;
  /** A button or Question answer inside an answer: a continuation, never a new session. */
  followUp?: boolean;
}) {
  if (followUp) return false;
  if (!previousUserAt) return true; // first message of the chat
  if (at.toDateString() !== (lastAnswerAt ?? previousUserAt).toDateString()) return true; // new day
  return !!lastAnswerAt && at.getTime() - lastAnswerAt.getTime() >= AWAY_MS;
}
