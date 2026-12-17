import { AvatarsController } from './avatars.controller';

describe('AvatarsController', () => {
  let controller: AvatarsController;
  let avatarsService: Record<string, jest.Mock>;

  beforeEach(() => {
    avatarsService = {
      presignAvatar: jest.fn(),
      confirmAvatar: jest.fn(),
      markAvatarAsProcessed: jest.fn(),
    };
    controller = new AvatarsController(avatarsService as any);
  });

  it('presignAvatar delega userId y datos del archivo', () => {
    const payload = {
      userId: 'user-1',
      fileName: 'foto.png',
      contentType: 'image/png',
    };
    avatarsService.presignAvatar.mockReturnValue('presigned');

    expect(controller.presignAvatar(payload as any)).toBe('presigned');
    expect(avatarsService.presignAvatar).toHaveBeenCalledWith('user-1', {
      fileName: 'foto.png',
      contentType: 'image/png',
    });
  });

  it('confirmAvatar delega userId, avatarId y fileKey', () => {
    const payload = {
      userId: 'user-1',
      avatarId: 'avatar-1',
      fileKey: 'users/user-1/img-avatar-1-original.png',
    };
    avatarsService.confirmAvatar.mockReturnValue('confirmed');

    expect(controller.confirmAvatar(payload as any)).toBe('confirmed');
    expect(avatarsService.confirmAvatar).toHaveBeenCalledWith('user-1', {
      avatarId: 'avatar-1',
      fileKey: 'users/user-1/img-avatar-1-original.png',
    });
  });

  it('markAvatarAsProcessed delega avatarId y avatarKey', () => {
    const payload = {
      avatarId: 'avatar-1',
      avatarKey: 'users/user-1/img-avatar-1-avatar.webp',
    };
    avatarsService.markAvatarAsProcessed.mockReturnValue({ success: true });

    expect(controller.markAvatarAsProcessed(payload as any)).toEqual({
      success: true,
    });
    expect(avatarsService.markAvatarAsProcessed).toHaveBeenCalledWith(
      'avatar-1',
      'users/user-1/img-avatar-1-avatar.webp',
    );
  });
});
