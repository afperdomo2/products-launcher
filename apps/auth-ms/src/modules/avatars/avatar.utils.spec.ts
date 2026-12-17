import { envs } from 'src/config';
import {
  AVATAR_CONTENT_TYPES,
  CONTENT_TYPE_BY_EXTENSION,
  MAX_AVATAR_SIZE_BYTES,
  buildAvatarUrl,
  escapeRegex,
  getFileExtension,
  isAllowedContentType,
  uuidv7,
} from './avatar.utils';

describe('avatar.utils', () => {
  describe('getFileExtension', () => {
    it('devuelve la extensión en minúsculas', () => {
      expect(getFileExtension('foto.PNG')).toBe('png');
      expect(getFileExtension('a.b.JPEG')).toBe('jpeg');
    });

    it('devuelve string vacío si no hay extensión', () => {
      expect(getFileExtension('foto')).toBe('');
    });
  });

  describe('isAllowedContentType', () => {
    it('acepta jpeg, png y webp', () => {
      expect(AVATAR_CONTENT_TYPES).toEqual([
        'image/jpeg',
        'image/png',
        'image/webp',
      ]);
      for (const type of AVATAR_CONTENT_TYPES) {
        expect(isAllowedContentType(type)).toBe(true);
      }
    });

    it('rechaza otros tipos', () => {
      expect(isAllowedContentType('image/gif')).toBe(false);
      expect(isAllowedContentType('image/svg+xml')).toBe(false);
    });
  });

  it('expone los content types por extensión y el límite de 5 MB', () => {
    expect(CONTENT_TYPE_BY_EXTENSION).toEqual({
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    });
    expect(MAX_AVATAR_SIZE_BYTES).toBe(5 * 1024 * 1024);
  });

  describe('buildAvatarUrl', () => {
    it('devuelve null si no hay key', () => {
      expect(buildAvatarUrl()).toBeNull();
      expect(buildAvatarUrl(null)).toBeNull();
      expect(buildAvatarUrl('')).toBeNull();
    });

    it('concatena la URL pública de S3 con la key', () => {
      expect(buildAvatarUrl('users/user-1/img-avatar.webp')).toBe(
        `${envs.awsS3PublicUrl}/users/user-1/img-avatar.webp`,
      );
    });
  });

  describe('escapeRegex', () => {
    it('escapa caracteres especiales de regex', () => {
      const escaped = escapeRegex('a.b*c?[d](e){f}|^$\\');
      expect(escaped).toBe('a\\.b\\*c\\?\\[d\\]\\(e\\)\\{f\\}\\|\\^\\$\\\\');
      expect(new RegExp(`^${escaped}$`).test('a.b*c?[d](e){f}|^$\\')).toBe(
        true,
      );
    });
  });

  describe('uuidv7', () => {
    it('genera un UUID v7 con formato y variante RFC correctos', () => {
      const value = uuidv7();

      expect(value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    });

    it('genera valores distintos en llamadas sucesivas', () => {
      expect(uuidv7()).not.toBe(uuidv7());
    });
  });
});
