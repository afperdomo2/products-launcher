import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { AvatarStatus, Role } from '@app/common';
import { envs } from 'src/config';
import { AvatarsService } from './avatars.service';

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

const getSignedUrlMock = getSignedUrl as unknown as jest.Mock;

const expectRpcError = async (
  promise: Promise<unknown>,
  statusCode: number,
  message: string,
) => {
  let error: any;
  try {
    await promise;
  } catch (err) {
    error = err;
  }
  expect(error).toBeInstanceOf(RpcException);
  expect(error.getError()).toEqual({ statusCode, message });
};

const buildUser = (overrides: Record<string, any> = {}) => ({
  id: 'user-1',
  name: 'Ana Pérez',
  email: 'ana@example.com',
  password: 'hashed-password',
  role: Role.CUSTOMER,
  avatarId: null,
  avatarKey: null,
  avatarOriginalKey: null,
  avatarStatus: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  ...overrides,
});

const toResponse = (user: Record<string, any>) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  avatarUrl: user.avatarKey ? `${envs.awsS3PublicUrl}/${user.avatarKey}` : null,
  avatarStatus: user.avatarStatus ?? null,
});

describe('AvatarsService', () => {
  let service: AvatarsService;
  let userMock: Record<string, jest.Mock>;
  let s3Mock: { send: jest.Mock };
  let loggerMock: { log: jest.Mock; error: jest.Mock; warn: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AvatarsService();
    userMock = {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    };
    s3Mock = { send: jest.fn() };
    Object.defineProperty(service, 'user', {
      value: userMock,
      configurable: true,
    });
    (service as any).s3 = s3Mock;
    loggerMock = { log: jest.fn(), error: jest.fn(), warn: jest.fn() };
    (service as any).logger = loggerMock;
  });

  describe('presignAvatar', () => {
    it('firma un PUT a S3 y devuelve avatarId, fileKey y uploadUrl', async () => {
      getSignedUrlMock.mockResolvedValue('https://signed.test/put');

      const result = await service.presignAvatar('user-1', {
        fileName: 'foto.PNG',
        contentType: 'image/png',
      });

      expect(result.avatarId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      expect(result.fileKey).toBe(
        `users/user-1/img-${result.avatarId}-original.png`,
      );
      expect(result.uploadUrl).toBe('https://signed.test/put');

      expect(getSignedUrlMock).toHaveBeenCalledTimes(1);
      const [clientArg, commandArg, optionsArg] =
        getSignedUrlMock.mock.calls[0];
      expect(clientArg).toBe(s3Mock);
      expect(commandArg).toBeInstanceOf(PutObjectCommand);
      expect((commandArg as PutObjectCommand).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: result.fileKey,
        ContentType: 'image/png',
      });
      expect(optionsArg).toEqual({
        expiresIn: envs.awsS3PresignedExpirationMinutes * 60,
        signableHeaders: expect.any(Set),
      });
      expect(optionsArg.signableHeaders.has('content-type')).toBe(true);
    });

    it.each([
      [
        'extensión no permitida',
        { fileName: 'foto.gif', contentType: 'image/gif' },
      ],
      ['sin extensión', { fileName: 'foto', contentType: 'image/png' }],
      [
        'MIME no coincide con la extensión',
        { fileName: 'foto.png', contentType: 'image/jpeg' },
      ],
    ])('rechaza archivo con %s', async (_label, data) => {
      await expectRpcError(
        service.presignAvatar('user-1', data as any),
        HttpStatus.BAD_REQUEST,
        'Tipo de archivo no permitido. Usa JPG, PNG o WEBP con su tipo MIME correcto.',
      );
      expect(getSignedUrlMock).not.toHaveBeenCalled();
    });

    it('lanza INTERNAL_SERVER_ERROR si falla el firmado de la URL', async () => {
      getSignedUrlMock.mockRejectedValue(new Error('sign fail'));

      await expectRpcError(
        service.presignAvatar('user-1', {
          fileName: 'foto.png',
          contentType: 'image/png',
        }),
        HttpStatus.INTERNAL_SERVER_ERROR,
        'No se pudo generar la URL de subida',
      );
      expect(loggerMock.error).toHaveBeenCalledWith(
        'No se pudo firmar la URL de subida para el usuario user-1: sign fail',
      );
    });
  });

  describe('confirmAvatar', () => {
    const avatarId = 'avatar-1';
    const fileKey = `users/user-1/img-${avatarId}-original.png`;
    const processedKey = `users/user-1/img-${avatarId}-avatar.webp`;
    const data = { avatarId, fileKey };

    const notFoundError = Object.assign(new Error('NotFound'), {
      name: 'NotFound',
      $metadata: { httpStatusCode: HttpStatus.NOT_FOUND },
    });

    const mockHead = (
      head: Record<string, any>,
      optionsOrAfter:
        | {
            processedExists?: boolean;
            after?: (command: any) => Promise<any>;
          }
        | ((command: any) => Promise<any>) = {},
    ) => {
      const options =
        typeof optionsOrAfter === 'function'
          ? { after: optionsOrAfter }
          : optionsOrAfter;

      s3Mock.send.mockImplementation((command: any) => {
        if (command instanceof HeadObjectCommand) {
          if (command.input.Key === processedKey) {
            return options.processedExists
              ? Promise.resolve({
                  ContentLength: 1024,
                  ContentType: 'image/webp',
                })
              : Promise.reject(notFoundError);
          }
          return Promise.resolve(head);
        }
        return options.after ? options.after(command) : Promise.resolve({});
      });
    };

    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.confirmAvatar('user-1', data),
        HttpStatus.NOT_FOUND,
        'User #user-1 not found',
      );
      expect(s3Mock.send).not.toHaveBeenCalled();
    });

    it('rechaza un fileKey que no pertenece al usuario/avatar indicado', async () => {
      userMock.findUnique.mockResolvedValue(buildUser());

      await expectRpcError(
        service.confirmAvatar('user-1', {
          avatarId,
          fileKey: `users/user-2/img-${avatarId}-original.png`,
        }),
        HttpStatus.BAD_REQUEST,
        'fileKey inválido para este usuario y avatar',
      );
      expect(s3Mock.send).not.toHaveBeenCalled();
    });

    it.each([
      ['404 en metadata', { $metadata: { httpStatusCode: 404 } }],
      ['name NotFound', { name: 'NotFound' }],
      ['name NoSuchKey', { name: 'NoSuchKey' }],
    ])('rechaza si la imagen no existe en S3 (%s)', async (_label, error) => {
      userMock.findUnique.mockResolvedValue(buildUser());
      s3Mock.send.mockRejectedValueOnce(error);

      await expectRpcError(
        service.confirmAvatar('user-1', data),
        HttpStatus.BAD_REQUEST,
        'La imagen no existe en S3',
      );
    });

    it('lanza INTERNAL_SERVER_ERROR si falla la verificación en S3', async () => {
      userMock.findUnique.mockResolvedValue(buildUser());
      s3Mock.send.mockRejectedValueOnce(new Error('s3 down'));

      await expectRpcError(
        service.confirmAvatar('user-1', data),
        HttpStatus.INTERNAL_SERVER_ERROR,
        'No se pudo verificar la imagen en S3',
      );
      expect(loggerMock.error).toHaveBeenCalledWith(
        `No se pudo verificar ${fileKey} en S3: s3 down`,
      );
    });

    it('rechaza una imagen vacía', async () => {
      userMock.findUnique.mockResolvedValue(buildUser());
      mockHead({ ContentLength: 0, ContentType: 'image/png' });

      await expectRpcError(
        service.confirmAvatar('user-1', data),
        HttpStatus.BAD_REQUEST,
        'La imagen está vacía',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('rechaza una imagen que supera el tamaño máximo', async () => {
      userMock.findUnique.mockResolvedValue(buildUser());
      mockHead({
        ContentLength: 5 * 1024 * 1024 + 1,
        ContentType: 'image/png',
      });

      await expectRpcError(
        service.confirmAvatar('user-1', data),
        HttpStatus.BAD_REQUEST,
        'La imagen supera el tamaño máximo de 5 MB',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('rechaza si el ContentType de S3 no coincide o no es permitido', async () => {
      userMock.findUnique.mockResolvedValue(buildUser());
      mockHead({ ContentLength: 1024, ContentType: 'image/jpeg' });

      await expectRpcError(
        service.confirmAvatar('user-1', data),
        HttpStatus.BAD_REQUEST,
        'El tipo de archivo en S3 no es válido',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('guarda el avatar en PROCESSING y devuelve el usuario actualizado', async () => {
      const user = buildUser();
      const updated = buildUser({
        avatarId,
        avatarOriginalKey: fileKey,
        avatarStatus: AvatarStatus.PROCESSING,
      });
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockResolvedValue(updated);
      mockHead({ ContentLength: 1024, ContentType: 'image/png' });

      const result = await service.confirmAvatar('user-1', data);

      expect(s3Mock.send).toHaveBeenCalledWith(expect.any(HeadObjectCommand));
      const headCommand = s3Mock.send.mock.calls[0][0] as HeadObjectCommand;
      expect(headCommand.input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: fileKey,
      });
      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          avatarId,
          avatarOriginalKey: fileKey,
          avatarStatus: AvatarStatus.PROCESSING,
        },
      });
      expect(result).toEqual(toResponse(updated));
    });

    it('elimina best-effort el original anterior si cambia', async () => {
      const previousKey = 'users/user-1/img-old-original.png';
      userMock.findUnique.mockResolvedValue(
        buildUser({ avatarOriginalKey: previousKey }),
      );
      const updated = buildUser({
        avatarId,
        avatarOriginalKey: fileKey,
        avatarStatus: AvatarStatus.PROCESSING,
      });
      userMock.update.mockResolvedValue(updated);
      mockHead({ ContentLength: 1024, ContentType: 'image/png' });

      await service.confirmAvatar('user-1', data);

      const deleteCall = s3Mock.send.mock.calls.find(
        ([command]) => command instanceof DeleteObjectCommand,
      );
      expect(deleteCall).toBeDefined();
      expect((deleteCall[0] as DeleteObjectCommand).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: previousKey,
      });
    });

    it('marca READY si el WebP ya existe al confirmar (callback llegó antes)', async () => {
      const previousAvatarKey = 'users/user-1/img-old-avatar.webp';
      userMock.findUnique.mockResolvedValue(
        buildUser({ avatarKey: previousAvatarKey }),
      );
      userMock.update
        .mockResolvedValueOnce(
          buildUser({
            avatarId,
            avatarOriginalKey: fileKey,
            avatarStatus: AvatarStatus.PROCESSING,
            avatarKey: previousAvatarKey,
          }),
        )
        .mockResolvedValueOnce(
          buildUser({
            avatarId,
            avatarOriginalKey: fileKey,
            avatarStatus: AvatarStatus.READY,
            avatarKey: processedKey,
          }),
        );
      mockHead(
        { ContentLength: 1024, ContentType: 'image/png' },
        { processedExists: true },
      );

      const result = await service.confirmAvatar('user-1', data);

      expect(userMock.update).toHaveBeenLastCalledWith({
        where: { id: 'user-1' },
        data: {
          avatarKey: processedKey,
          avatarStatus: AvatarStatus.READY,
        },
      });
      expect(result.avatarStatus).toBe(AvatarStatus.READY);
      expect(result.avatarUrl).toBe(`${envs.awsS3PublicUrl}/${processedKey}`);
      const deleteCall = s3Mock.send.mock.calls.find(
        ([command]) => command instanceof DeleteObjectCommand,
      );
      expect(deleteCall).toBeDefined();
      expect((deleteCall[0] as DeleteObjectCommand).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: previousAvatarKey,
      });
    });

    it('no falla si no se puede eliminar el original anterior', async () => {
      const previousKey = 'users/user-1/img-old-original.png';
      userMock.findUnique.mockResolvedValue(
        buildUser({ avatarOriginalKey: previousKey }),
      );
      userMock.update.mockResolvedValue(
        buildUser({
          avatarId,
          avatarOriginalKey: fileKey,
          avatarStatus: AvatarStatus.PROCESSING,
        }),
      );
      mockHead({ ContentLength: 1024, ContentType: 'image/png' }, () =>
        Promise.reject(new Error('delete fail')),
      );

      await expect(
        service.confirmAvatar('user-1', data),
      ).resolves.toBeDefined();
      expect(loggerMock.warn).toHaveBeenCalledWith(
        `No se pudo eliminar original anterior ${previousKey}: delete fail`,
      );
    });
  });

  describe('markAvatarAsProcessed', () => {
    const avatarId = 'avatar-1';
    const expectedKey = `users/user-1/img-${avatarId}-avatar.webp`;

    it('ignora el callback si no existe un usuario con ese avatarId', async () => {
      userMock.findFirst.mockResolvedValue(null);

      await expect(
        service.markAvatarAsProcessed(avatarId, expectedKey),
      ).resolves.toEqual({ success: true });
      expect(userMock.findFirst).toHaveBeenCalledWith({
        where: { avatarId },
      });
      expect(userMock.update).not.toHaveBeenCalled();
      expect(loggerMock.warn).toHaveBeenCalledWith(
        `Callback de avatar ignorado: no existe usuario con avatarId=${avatarId}`,
      );
    });

    it('ignora el callback si el usuario no está en PROCESSING', async () => {
      userMock.findFirst.mockResolvedValue(
        buildUser({ avatarId, avatarStatus: AvatarStatus.READY }),
      );

      await expect(
        service.markAvatarAsProcessed(avatarId, expectedKey),
      ).resolves.toEqual({ success: true });
      expect(userMock.update).not.toHaveBeenCalled();
      expect(loggerMock.warn).toHaveBeenCalledWith(
        'Callback de avatar ignorado: usuario user-1 está en estado READY',
      );
    });

    it('rechaza un avatarKey que no corresponde al usuario y avatar', async () => {
      userMock.findFirst.mockResolvedValue(
        buildUser({ avatarId, avatarStatus: AvatarStatus.PROCESSING }),
      );

      await expectRpcError(
        service.markAvatarAsProcessed(avatarId, 'users/user-1/otro.webp'),
        HttpStatus.BAD_REQUEST,
        'avatarKey inválido para este avatar',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('marca el avatar como READY y limpia el avatar anterior si cambia', async () => {
      const previousKey = 'users/user-1/img-old-avatar.webp';
      userMock.findFirst.mockResolvedValue(
        buildUser({
          avatarId,
          avatarStatus: AvatarStatus.PROCESSING,
          avatarKey: previousKey,
        }),
      );
      userMock.update.mockResolvedValue({});
      s3Mock.send.mockResolvedValue({});

      await expect(
        service.markAvatarAsProcessed(avatarId, expectedKey),
      ).resolves.toEqual({ success: true });

      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          avatarKey: expectedKey,
          avatarStatus: AvatarStatus.READY,
        },
      });
      expect(s3Mock.send).toHaveBeenCalledWith(expect.any(DeleteObjectCommand));
      const deleteCommand = s3Mock.send.mock.calls[0][0] as DeleteObjectCommand;
      expect(deleteCommand.input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: previousKey,
      });
      expect(loggerMock.log).toHaveBeenCalledWith(
        `Avatar READY para usuario user-1 (${expectedKey})`,
      );
    });

    it('no intenta borrar si no había avatar anterior', async () => {
      userMock.findFirst.mockResolvedValue(
        buildUser({
          avatarId,
          avatarStatus: AvatarStatus.PROCESSING,
          avatarKey: null,
        }),
      );
      userMock.update.mockResolvedValue({});

      await expect(
        service.markAvatarAsProcessed(avatarId, expectedKey),
      ).resolves.toEqual({ success: true });
      expect(s3Mock.send).not.toHaveBeenCalled();
    });
  });

  describe('reconcileAvatar', () => {
    const avatarId = 'avatar-1';
    const processedKey = `users/user-1/img-${avatarId}-avatar.webp`;

    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.reconcileAvatar('user-1'),
        HttpStatus.NOT_FOUND,
        'User #user-1 not found',
      );
      expect(s3Mock.send).not.toHaveBeenCalled();
    });

    it('no consulta S3 si el avatar no está en PROCESSING', async () => {
      const user = buildUser({
        avatarId,
        avatarStatus: AvatarStatus.READY,
        avatarKey: processedKey,
      });
      userMock.findUnique.mockResolvedValue(user);

      const result = await service.reconcileAvatar('user-1');

      expect(s3Mock.send).not.toHaveBeenCalled();
      expect(result).toEqual(toResponse(user));
    });

    it('deja PROCESSING si el WebP todavía no existe en S3', async () => {
      const user = buildUser({
        avatarId,
        avatarStatus: AvatarStatus.PROCESSING,
      });
      userMock.findUnique.mockResolvedValue(user);
      s3Mock.send.mockRejectedValue(
        Object.assign(new Error('NotFound'), {
          name: 'NotFound',
          $metadata: { httpStatusCode: HttpStatus.NOT_FOUND },
        }),
      );

      const result = await service.reconcileAvatar('user-1');

      expect(s3Mock.send).toHaveBeenCalledWith(expect.any(HeadObjectCommand));
      const headCommand = s3Mock.send.mock.calls[0][0] as HeadObjectCommand;
      expect(headCommand.input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: processedKey,
      });
      expect(userMock.update).not.toHaveBeenCalled();
      expect(result.avatarStatus).toBe(AvatarStatus.PROCESSING);
    });

    it('marca READY si el WebP ya existe y limpia el avatar anterior', async () => {
      const previousAvatarKey = 'users/user-1/img-old-avatar.webp';
      const user = buildUser({
        avatarId,
        avatarStatus: AvatarStatus.PROCESSING,
        avatarKey: previousAvatarKey,
      });
      const updated = buildUser({
        avatarId,
        avatarStatus: AvatarStatus.READY,
        avatarKey: processedKey,
      });
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockResolvedValue(updated);
      s3Mock.send.mockResolvedValue({});

      const result = await service.reconcileAvatar('user-1');

      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          avatarKey: processedKey,
          avatarStatus: AvatarStatus.READY,
        },
      });
      expect(result).toEqual(toResponse(updated));
      const deleteCall = s3Mock.send.mock.calls.find(
        ([command]) => command instanceof DeleteObjectCommand,
      );
      expect(deleteCall).toBeDefined();
      expect((deleteCall[0] as DeleteObjectCommand).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Key: previousAvatarKey,
      });
      expect(loggerMock.log).toHaveBeenCalledWith(
        `Avatar READY al reconciliar para usuario user-1 (${processedKey})`,
      );
    });
  });

  describe('removeUserObjects', () => {
    it('lista y elimina todos los objetos del usuario paginando por continuación', async () => {
      s3Mock.send
        .mockResolvedValueOnce({
          Contents: [{ Key: 'users/user-1/a.png' }],
          IsTruncated: true,
          NextContinuationToken: 'tok-1',
        })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          Contents: [{ Key: 'users/user-1/b.webp' }, { Key: undefined }],
          IsTruncated: false,
        })
        .mockResolvedValueOnce({});

      await expect(
        service.removeUserObjects('user-1'),
      ).resolves.toBeUndefined();

      expect(s3Mock.send).toHaveBeenCalledTimes(4);
      const firstList = s3Mock.send.mock.calls[0][0];
      expect(firstList).toBeInstanceOf(ListObjectsV2Command);
      expect((firstList as ListObjectsV2Command).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Prefix: 'users/user-1/',
        ContinuationToken: undefined,
      });
      const firstDelete = s3Mock.send.mock.calls[1][0];
      expect(firstDelete).toBeInstanceOf(DeleteObjectsCommand);
      expect((firstDelete as DeleteObjectsCommand).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Delete: {
          Objects: [{ Key: 'users/user-1/a.png' }],
          Quiet: true,
        },
      });
      const secondList = s3Mock.send.mock.calls[2][0];
      expect((secondList as ListObjectsV2Command).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Prefix: 'users/user-1/',
        ContinuationToken: 'tok-1',
      });
      const secondDelete = s3Mock.send.mock.calls[3][0];
      expect((secondDelete as DeleteObjectsCommand).input).toEqual({
        Bucket: envs.awsS3BucketName,
        Delete: {
          Objects: [{ Key: 'users/user-1/b.webp' }],
          Quiet: true,
        },
      });
    });

    it('no llama DeleteObjects si no hay objetos', async () => {
      s3Mock.send.mockResolvedValueOnce({
        Contents: [],
        IsTruncated: false,
      });

      await expect(
        service.removeUserObjects('user-1'),
      ).resolves.toBeUndefined();
      expect(s3Mock.send).toHaveBeenCalledTimes(1);
    });

    it('registra un warning y no lanza si falla S3', async () => {
      s3Mock.send.mockRejectedValueOnce(new Error('s3 down'));

      await expect(
        service.removeUserObjects('user-1'),
      ).resolves.toBeUndefined();
      expect(loggerMock.warn).toHaveBeenCalledWith(
        'No se pudieron eliminar los objetos S3 del usuario user-1: s3 down',
      );
    });
  });
});
