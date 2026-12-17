/**
 * "Validate on published theme" for the cart edit-button anchor (Figma
 * `644:82931` / `644:82940`).
 *
 * Checks the merchant's CSS selector against the cart preview DOM. The selector
 * only ever reaches `querySelectorAll` on the given root — it is never
 * evaluated as script ("Custom JavaScript is never executed").
 */

export type CartAnchorValidationResult =
  | { status: 'invalid-syntax' }
  | { status: 'not-found' }
  | { status: 'found'; count: number };

export function validateCartAnchorSelector(
  selector: string,
  root: ParentNode,
): CartAnchorValidationResult {
  const trimmed = selector.trim();
  if (!trimmed) return { status: 'invalid-syntax' };

  let count: number;
  try {
    count = root.querySelectorAll(trimmed).length;
  } catch {
    // `querySelectorAll` throws a SyntaxError for a malformed selector.
    return { status: 'invalid-syntax' };
  }

  return count > 0 ? { status: 'found', count } : { status: 'not-found' };
}
