/** Design-tab picker groups; the value also forms the recent-choices localStorage key. */
export enum WordsearchPickerGroup {
  SHAPE = 'shape',
  STYLE = 'style',
  HIGHLIGHT = 'highlight',
}

/** Grid-size matrix cell state; the value is exposed as `data-state`. */
export enum WsMatrixCellState {
  SELECTED = 'selected',
  ADDING = 'adding',
  REMOVING = 'removing',
  EMPTY = 'empty',
}
