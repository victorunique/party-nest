import { describe, expect, it } from 'vitest';
import {
  extractCustomIllustrationUrl,
  mergeCustomIllustrationConfig,
  validateCustomImageDataUrl,
  validateUploadedImageFileMeta
} from '../../src/core/validation/image-upload.engine';

describe('Custom Illustration Upload Validation & Config Helpers (TDD)', () => {
  describe('validateUploadedImageFileMeta', () => {
    it('accepts PNG, JPEG, WebP, and SVG up to 5MB', () => {
      expect(validateUploadedImageFileMeta({ type: 'image/png', size: 1024, name: 'a.png' }).ok).toBe(true);
      expect(validateUploadedImageFileMeta({ type: 'image/jpeg', size: 5 * 1024 * 1024, name: 'b.jpg' }).ok).toBe(true);
      expect(validateUploadedImageFileMeta({ type: 'image/webp', size: 500_000, name: 'c.webp' }).ok).toBe(true);
      expect(validateUploadedImageFileMeta({ type: 'image/svg+xml', size: 10_000, name: 'd.svg' }).ok).toBe(true);
    });

    it('rejects unsupported MIME types and files exceeding 5MB', () => {
      const badType = validateUploadedImageFileMeta({ type: 'application/pdf', size: 1000, name: 'doc.pdf' });
      expect(badType.ok).toBe(false);
      if (!badType.ok) expect(badType.error).toContain('PNG, JPG, WebP, or SVG');

      const tooBig = validateUploadedImageFileMeta({
        type: 'image/png',
        size: 5 * 1024 * 1024 + 1,
        name: 'huge.png'
      });
      expect(tooBig.ok).toBe(false);
      if (!tooBig.ok) expect(tooBig.error).toContain('5 MB');
    });
  });

  describe('validateCustomImageDataUrl', () => {
    it('accepts valid base64 image data URLs and rejects script/non-image URLs', () => {
      const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      expect(validateCustomImageDataUrl(validPng).ok).toBe(true);

      const badUrl = 'javascript:alert(1)';
      expect(validateCustomImageDataUrl(badUrl).ok).toBe(false);

      const unsafeSvg = `data:image/svg+xml;base64,${Buffer.from('<svg><script>alert(1)</script></svg>').toString('base64')}`;
      expect(validateCustomImageDataUrl(unsafeSvg).ok).toBe(false);
    });
  });

  describe('extractCustomIllustrationUrl & mergeCustomIllustrationConfig', () => {
    it('extracts and merges customIllustrationUrl cleanly in themeConfigJson', () => {
      const merged = mergeCustomIllustrationConfig('{"accent":"star"}', 'data:image/png;base64,AAAA');
      expect(extractCustomIllustrationUrl(merged)).toBe('data:image/png;base64,AAAA');

      const cleared = mergeCustomIllustrationConfig(merged, null);
      expect(extractCustomIllustrationUrl(cleared)).toBeNull();
      expect(extractCustomIllustrationUrl('invalid-json')).toBeNull();
    });
  });
});
