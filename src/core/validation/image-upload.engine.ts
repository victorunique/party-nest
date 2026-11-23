export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_STORED_DATA_URL_LENGTH = 900_000; // Safe limit for Cloudflare D1 single row

export const ALLOWED_IMAGE_MIME_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml'
];

export interface ImageFileMeta {
  readonly type: string;
  readonly size: number;
  readonly name: string;
}

export type ImageCheckResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export function validateUploadedImageFileMeta(meta: ImageFileMeta): ImageCheckResult {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(meta.type)) {
    return {
      ok: false,
      error: 'Unsupported format. Please upload a PNG, JPG, WebP, or SVG image.'
    };
  }
  if (meta.size <= 0 || meta.size > MAX_UPLOAD_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Image file size must be 5 MB or smaller.'
    };
  }
  return { ok: true };
}

const DATA_URL_PREFIX_REGEX = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

function containsUnsafeSvgScript(dataUrl: string): boolean {
  if (!dataUrl.startsWith('data:image/svg+xml;base64,')) return false;
  const base64Part = dataUrl.slice('data:image/svg+xml;base64,'.length);
  try {
    const decoded = atob(base64Part).toLowerCase();
    return decoded.includes('<script') || decoded.includes('onload=') || decoded.includes('onerror=');
  } catch {
    return true;
  }
}

export function validateCustomImageDataUrl(dataUrl: string): ImageCheckResult {
  if (dataUrl.length > MAX_STORED_DATA_URL_LENGTH) {
    return {
      ok: false,
      error: 'Compressed image is still too large to store. Please choose a simpler or smaller image.'
    };
  }
  if (!DATA_URL_PREFIX_REGEX.test(dataUrl) || containsUnsafeSvgScript(dataUrl)) {
    return {
      ok: false,
      error: 'Invalid or unsafe custom image data.'
    };
  }
  return { ok: true };
}

export function extractCustomIllustrationUrl(themeConfigJson: string | undefined | null): string | null {
  if (!themeConfigJson) return null;
  try {
    const parsed = JSON.parse(themeConfigJson) as { readonly customIllustrationUrl?: unknown };
    return typeof parsed.customIllustrationUrl === 'string' && parsed.customIllustrationUrl.length > 0
      ? parsed.customIllustrationUrl
      : null;
  } catch {
    return null;
  }
}

export function mergeCustomIllustrationConfig(
  existingJson: string | undefined | null,
  customUrl: string | null
): string {
  let base: Record<string, unknown> = {};
  if (existingJson) {
    try {
      const parsed = JSON.parse(existingJson) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') base = { ...parsed };
    } catch {
      base = {};
    }
  }
  if (customUrl) {
    base.customIllustrationUrl = customUrl;
  } else {
    delete base.customIllustrationUrl;
  }
  return JSON.stringify(base);
}
