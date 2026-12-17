import { randomBytes } from 'crypto';

import { envs } from 'src/config';

export const AVATAR_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AvatarContentType = (typeof AVATAR_CONTENT_TYPES)[number];

export const CONTENT_TYPE_BY_EXTENSION: Record<string, AvatarContentType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

export function getFileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex === -1) return '';
  return fileName.slice(dotIndex + 1).toLowerCase();
}

export function isAllowedContentType(
  value: string,
): value is AvatarContentType {
  return (AVATAR_CONTENT_TYPES as readonly string[]).includes(value);
}

export function buildAvatarUrl(avatarKey?: string | null): string | null {
  if (!avatarKey) return null;
  return `${envs.awsS3PublicUrl}/${avatarKey}`;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Genera un UUID v7 (RFC 9562): timestamp Unix ms de 48 bits + 74 bits aleatorios.
 */
export function uuidv7(): string {
  const bytes = randomBytes(16);
  const timestamp = BigInt(Date.now());

  bytes[0] = Number((timestamp >> 40n) & 0xffn);
  bytes[1] = Number((timestamp >> 32n) & 0xffn);
  bytes[2] = Number((timestamp >> 24n) & 0xffn);
  bytes[3] = Number((timestamp >> 16n) & 0xffn);
  bytes[4] = Number((timestamp >> 8n) & 0xffn);
  bytes[5] = Number(timestamp & 0xffn);

  // Versión 7 en el nibble alto del byte 6
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  // Variante RFC 4122 (10xx) en los bits altos del byte 8
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
