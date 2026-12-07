// True for links that must never be used as an image: script or file links,
// and data links other than images (data:image/... is allowed by the callers).
export const isUnsafeImageUrl = (val) => {
  const lower = val.toLowerCase();
  if (lower.startsWith('data:image/')) return false;
  return lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:') || lower.startsWith('file:');
};

export const sanitizeImageURI = (val) => {
  if (!val || typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  // Strictly allow base64 image data URIs or blob URLs
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (isUnsafeImageUrl(trimmed)) return '';
  // Allow safe relative/local image asset paths
  if (/^[a-zA-Z0-9_\-./]+\.(png|jpe?g|webp|svg|gif|ico)$/i.test(trimmed)) {
    return trimmed;
  }
  // Allow standard web URLs
  if (/^https?:\/\/[^\s$.?#].[^\s]*$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
};
