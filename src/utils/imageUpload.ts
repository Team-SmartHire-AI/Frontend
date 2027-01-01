export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg']);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g)$/i;

export function isValidImageFile(file: File): string | null {
  const hasValidType =
    ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) ||
    ALLOWED_EXTENSIONS.test(file.name);

  if (!hasValidType) {
    return 'Please upload a PNG, JPG, or JPEG image.';
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image size must be 2 MB or less.';
  }

  return null;
}
