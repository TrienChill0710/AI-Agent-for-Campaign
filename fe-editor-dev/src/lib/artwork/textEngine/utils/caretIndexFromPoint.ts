const MIRRORED_STYLE_PROPS = [
  'boxSizing',
  'width',
  'height',
  'marginTop',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'lineHeight',
  'textAlign',
  'textTransform',
  'textIndent',
  'whiteSpace',
  'wordSpacing',
  'wordBreak',
  'overflowWrap',
  'tabSize',
] as const;

export function caretIndexFromPoint(
  textarea: HTMLTextAreaElement,
  clientX: number,
  clientY: number,
  measureValue?: string,
): number | null {
  const value = measureValue ?? textarea.value;
  if (value.length === 0) return 0;

  const doc = textarea.ownerDocument;
  const view = doc.defaultView;
  const parent = textarea.parentElement;
  if (!view || !parent) return null;

  const computed = view.getComputedStyle(textarea);
  const mirror = doc.createElement('div');
  const style = mirror.style;
  for (const prop of MIRRORED_STYLE_PROPS) {
    style[prop] = computed[prop];
  }
  style.whiteSpace = computed.whiteSpace.startsWith('pre')
    ? computed.whiteSpace
    : computed.whiteSpace === 'nowrap'
      ? 'pre'
      : 'pre-wrap';
  style.position = 'absolute';
  style.left = textarea.style.left || '0px';
  style.top = textarea.style.top || '0px';
  style.transform = textarea.style.transform || '';
  style.transformOrigin = textarea.style.transformOrigin || '';
  style.visibility = 'hidden';
  style.pointerEvents = 'none';
  style.overflow = 'hidden';
  style.marginRight = '0';
  style.marginBottom = '0';
  style.marginLeft = '0';

  const textNode = doc.createTextNode(value);
  mirror.appendChild(textNode);
  parent.appendChild(mirror);

  try {
    const range = doc.createRange();
    let best = value.length;
    let bestDist = Infinity;
    let bestVerticalDist = Infinity;

    for (let i = 0; i < value.length; i += 1) {
      range.setStart(textNode, i);
      range.setEnd(textNode, i + 1);
      const rects = range.getClientRects();
      for (const rect of rects) {
        const withinLine = clientY >= rect.top && clientY <= rect.bottom;
        const verticalDist = withinLine
          ? 0
          : Math.min(Math.abs(clientY - rect.top), Math.abs(clientY - rect.bottom));
        const candidates: Array<{ index: number; dist: number }> = [
          { index: i, dist: Math.abs(clientX - rect.left) },
          { index: i + 1, dist: Math.abs(clientX - rect.right) },
        ];
        for (const candidate of candidates) {
          if (
            verticalDist < bestVerticalDist ||
            (verticalDist === bestVerticalDist && candidate.dist < bestDist)
          ) {
            bestVerticalDist = verticalDist;
            bestDist = candidate.dist;
            best = candidate.index;
          }
        }
      }
    }

    return best;
  } finally {
    parent.removeChild(mirror);
  }
}
