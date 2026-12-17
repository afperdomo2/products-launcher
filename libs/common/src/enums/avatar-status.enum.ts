export const AvatarStatus = {
  PROCESSING: 'PROCESSING',
  READY: 'READY',
} as const;

export type AvatarStatus = (typeof AvatarStatus)[keyof typeof AvatarStatus];
