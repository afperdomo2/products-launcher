import { RpcException } from '@nestjs/microservices';
import { of, throwError } from 'rxjs';

import { AvatarsController } from './avatars.controller';
import { InternalAvatarsController } from './internal-avatars.controller';

describe('AvatarsController (gateway)', () => {
  let controller: AvatarsController;
  let clientMock: { send: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    clientMock = { send: jest.fn() };
    controller = new AvatarsController(clientMock as any);
  });

  it('presignAvatar envía avatars.presign con el userId de la sesión', async () => {
    const result = {
      avatarId: 'avatar-1',
      fileKey: 'users/user-1/img-avatar-1-original.png',
      uploadUrl: 'https://signed.test/put',
    };
    const dto = { fileName: 'foto.png', contentType: 'image/png' };
    clientMock.send.mockReturnValue(of(result));

    await expect(
      controller.presignAvatar({ id: 'user-1' } as any, dto as any),
    ).resolves.toEqual(result);
    expect(clientMock.send).toHaveBeenCalledWith('avatars.presign', {
      userId: 'user-1',
      fileName: 'foto.png',
      contentType: 'image/png',
    });
  });

  it('presignAvatar propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 400, message: 'bad file' })),
    );

    await expect(
      controller.presignAvatar(
        { id: 'user-1' } as any,
        { fileName: 'foto.gif', contentType: 'image/gif' } as any,
      ),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('confirmAvatar envía avatars.confirm con el userId de la sesión', async () => {
    const result = { id: 'user-1', avatarStatus: 'PROCESSING' };
    const dto = {
      avatarId: 'avatar-1',
      fileKey: 'users/user-1/img-avatar-1-original.png',
    };
    clientMock.send.mockReturnValue(of(result));

    await expect(
      controller.confirmAvatar({ id: 'user-1' } as any, dto as any),
    ).resolves.toEqual(result);
    expect(clientMock.send).toHaveBeenCalledWith('avatars.confirm', {
      userId: 'user-1',
      avatarId: 'avatar-1',
      fileKey: 'users/user-1/img-avatar-1-original.png',
    });
  });

  it('confirmAvatar propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 400, message: 'invalid key' })),
    );

    await expect(
      controller.confirmAvatar(
        { id: 'user-1' } as any,
        { avatarId: 'avatar-1', fileKey: 'bad' } as any,
      ),
    ).rejects.toBeInstanceOf(RpcException);
  });
});

describe('InternalAvatarsController', () => {
  let controller: InternalAvatarsController;
  let clientMock: { send: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    clientMock = { send: jest.fn() };
    controller = new InternalAvatarsController(clientMock as any);
  });

  it('markAsProcessed envía avatars.processed con avatarId y avatarKey', async () => {
    clientMock.send.mockReturnValue(of(undefined));

    await expect(
      controller.markAsProcessed('avatar-1', {
        avatarKey: 'users/user-1/img-avatar-1-avatar.webp',
      } as any),
    ).resolves.toBeUndefined();
    expect(clientMock.send).toHaveBeenCalledWith('avatars.processed', {
      avatarId: 'avatar-1',
      avatarKey: 'users/user-1/img-avatar-1-avatar.webp',
    });
  });

  it('markAsProcessed propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 400, message: 'invalid avatarKey' })),
    );

    await expect(
      controller.markAsProcessed('avatar-1', {
        avatarKey: 'bad',
      } as any),
    ).rejects.toBeInstanceOf(RpcException);
  });
});
