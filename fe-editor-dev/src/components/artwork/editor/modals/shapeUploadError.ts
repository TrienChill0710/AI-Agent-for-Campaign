/**
 * An upload the modal should explain as is (its message is user-facing), because trying the
 * same file again cannot help: e.g. no shape in it, or a shape too detailed to keep. Any other
 * error shows the modal's generic "try again" message.
 */
export class ShapeUploadError extends Error {
  override name = 'ShapeUploadError';
}
