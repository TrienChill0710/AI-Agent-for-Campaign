/** Message types between the editor and the Word Cloud layout worker. */
export enum WcLayoutMessage {
  LAYOUT = 'layout',
  RESULT = 'result',
  ERROR = 'error',
}

/** The docked tile pickers of the Design tab (one open at a time; keys the recently used list). */
export enum WcPickerGroup {
  SHAPE = 'shape',
  DIRECTION = 'direction',
  WARP = 'warp',
}

/** How a relayout ended: applied, dropped (a newer request, or the layer is gone), or failed. */
export enum WcRelayoutOutcome {
  APPLIED = 'applied',
  DROPPED = 'dropped',
  FAILED = 'failed',
}

/**
 * Thumbnail folders exported from Figma: the warp picker (`16282:113283`, the preset's name,
 * warped) and the direction picker (`16289:130079`, words at the preset's angles).
 */
export enum WcThumbFolder {
  WARP = '/images/artwork/wordcloud/warps',
  DIRECTION = '/images/artwork/wordcloud/directions',
}
