// Figma-style zoom ladder, in the display-percentage space the toolbar and
// zoom shortcuts work in (25% … 4000%). Rungs are log-spaced ~1.2–1.5× apart
// so every discrete step (toolbar, Cmd+/Cmd-) lands on a "nice" percentage.
// Wheel/pinch zoom is continuous (see useArtworkLayout) and does not snap.
export const ZOOM_LADDER_PERCENT = [
  25, 33, 50, 66, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000,
  2500, 3000, 4000,
] as const;

// Continuous position of `percent` along ZOOM_LADDER_PERCENT: an integer at
// each rung, fractional between rungs (log-spaced so input maps evenly).
// Values outside the ladder extrapolate linearly with the nearest rung
// spacing.
export function ladderPositionOfPercent(percent: number): number {
  const logPercent = Math.log(percent);
  if (percent <= ZOOM_LADDER_PERCENT[0]) {
    const spacing = Math.log(ZOOM_LADDER_PERCENT[1]) - Math.log(ZOOM_LADDER_PERCENT[0]);
    return (logPercent - Math.log(ZOOM_LADDER_PERCENT[0])) / spacing;
  }
  const last = ZOOM_LADDER_PERCENT.length - 1;
  if (percent >= ZOOM_LADDER_PERCENT[last]) {
    const spacing = Math.log(ZOOM_LADDER_PERCENT[last]) - Math.log(ZOOM_LADDER_PERCENT[last - 1]);
    return last + (logPercent - Math.log(ZOOM_LADDER_PERCENT[last])) / spacing;
  }
  for (let i = 1; i <= last; i++) {
    if (percent <= ZOOM_LADDER_PERCENT[i]) {
      const logRung = Math.log(ZOOM_LADDER_PERCENT[i - 1]);
      return i - 1 + (logPercent - logRung) / (Math.log(ZOOM_LADDER_PERCENT[i]) - logRung);
    }
  }
  return last;
}

// Inverse of ladderPositionOfPercent: the percentage for an arbitrary
// (possibly fractional) ladder position.
export function ladderZoomPercentAt(position: number): number {
  const last = ZOOM_LADDER_PERCENT.length - 1;
  const i = Math.max(0, Math.min(last - 1, Math.floor(position)));
  const t = Math.max(0, Math.min(1, position - i));
  const logRung = Math.log(ZOOM_LADDER_PERCENT[i]);
  return Math.exp(logRung + (Math.log(ZOOM_LADDER_PERCENT[i + 1]) - logRung) * t);
}

// Zoom one rung up (direction 1) or down (direction -1), snapping from an
// in-between percentage to its nearest rung first — the Cmd+/Cmd- behavior.
export function stepZoomPercent(percent: number, direction: 1 | -1): number {
  return ladderZoomPercentAt(Math.round(ladderPositionOfPercent(percent)) + direction);
}
