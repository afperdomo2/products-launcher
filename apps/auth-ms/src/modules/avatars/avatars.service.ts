import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient, User } from '@prisma/auth-client';
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { AvatarStatus } from '@app/common';
import { envs } from 'src/config';
import {
  buildAvatarUrl,
  CONTENT_TYPE_BY_EXTENSION,
  escapeRegex,
  getFileExtension,
  isAllowedContentType,
  MAX_AVATAR_SIZE_BYTES,
  uuidv7,
} from './avatar.utils';
import { ConfirmAvatarDto, PresignedAvatarDto } from './dto';

@Injectable()
export class AvatarsService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('AvatarsService');
  private readonly s3 = new S3Client({
    region: envs.awsRegion,
    // Evita que el SDK agregue checksums CRC32 al presignar un PUT vacío;
    // el navegador sube el binario completo con la URL firmada.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  private readonly bucket = envs.awsS3BucketName;

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async presignAvatar(
    userId: string,
    data: Pick<PresignedAvatarDto, 'fileName' | 'contentType'>,
  ) {
    const extension = getFileExtension(data.fileName);
    const expectedContentType = CONTENT_TYPE_BY_EXTENSION[extension];

    if (!expectedContentType || expectedContentType !== data.contentType) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message:
          'Tipo de archivo no permitido. Usa JPG, PNG o WEBP con su tipo MIME correcto.',
      });
    }

    const avatarId = uuidv7();
    const fileKey = `users/${userId}/img-${avatarId}-original.${extension}`;

    try {
      const uploadUrl = await getSignedUrl(
        this.s3,
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: fileKey,
          ContentType: data.contentType,
        }),
        {
          expiresIn: envs.awsS3PresignedExpirationMinutes * 60,
          signableHeaders: new Set(['content-type']),
        },
      );

      return { avatarId, fileKey, uploadUrl };
    } catch (error) {
      this.logger.error(
        `No se pudo firmar la URL de subida para el usuario ${userId}: ${error?.message}`,
      );
      throw new RpcException({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'No se pudo generar la URL de subida',
      });
    }
  }

  async confirmAvatar(
    userId: string,
    data: Pick<ConfirmAvatarDto, 'avatarId' | 'fileKey'>,
  ) {
    const user = await this.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${userId} not found`,
      });
    }

    const keyRegex = new RegExp(
      `^users/${escapeRegex(userId)}/img-${escapeRegex(data.avatarId)}-original\\.(jpg|jpeg|png|webp)$`,
    );
    const keyMatch = data.fileKey.match(keyRegex);
    if (!keyMatch) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'fileKey inválido para este usuario y avatar',
      });
    }

    const extension = keyMatch[1].toLowerCase();
    const expectedContentType = CONTENT_TYPE_BY_EXTENSION[extension];

    let head;
    try {
      head = await this.s3.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: data.fileKey }),
      );
    } catch (error) {
      if (
        error?.$metadata?.httpStatusCode === HttpStatus.NOT_FOUND ||
        error?.name === 'NotFound' ||
        error?.name === 'NoSuchKey'
      ) {
        throw new RpcException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'La imagen no existe en S3',
        });
      }
      this.logger.error(
        `No se pudo verificar ${data.fileKey} en S3: ${error?.message}`,
      );
      throw new RpcException({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'No se pudo verificar la imagen en S3',
      });
    }

    const contentLength = head.ContentLength ?? 0;
    if (contentLength <= 0) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'La imagen está vacía',
      });
    }
    if (contentLength > MAX_AVATAR_SIZE_BYTES) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'La imagen supera el tamaño máximo de 5 MB',
      });
    }

    const receivedContentType = (head.ContentType ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    if (
      !isAllowedContentType(receivedContentType) ||
      receivedContentType !== expectedContentType
    ) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'El tipo de archivo en S3 no es válido',
      });
    }

    const previousOriginalKey = user.avatarOriginalKey;
    const previousAvatarKey = user.avatarKey;

    let updated = await this.user.update({
      where: { id: userId },
      data: {
        avatarId: data.avatarId,
        avatarOriginalKey: data.fileKey,
        avatarStatus: AvatarStatus.PROCESSING,
      },
    });

    if (previousOriginalKey && previousOriginalKey !== data.fileKey) {
      await this.deleteObjectBestEffort(
        previousOriginalKey,
        'original anterior',
      );
    }

    // Si la Lambda terminó antes de este confirm, su callback se ignoró
    // porque el avatarId todavía no estaba guardado. Detectamos el WebP ya
    // generado para marcar READY y evitar que el avatar quede en PROCESSING.
    const processedKey = `users/${userId}/img-${data.avatarId}-avatar.webp`;
    if (await this.processedAvatarExists(processedKey)) {
      updated = await this.user.update({
        where: { id: userId },
        data: {
          avatarKey: processedKey,
          avatarStatus: AvatarStatus.READY,
        },
      });

      if (previousAvatarKey && previousAvatarKey !== processedKey) {
        await this.deleteObjectBestEffort(previousAvatarKey, 'avatar anterior');
      }

      this.logger.log(
        `Avatar READY al confirmar (WebP ya procesado) para usuario ${userId} (${processedKey})`,
      );
    }

    return this.toUserResponse(updated);
  }

  async markAvatarAsProcessed(avatarId: string, avatarKey: string) {
    const user = await this.user.findFirst({ where: { avatarId } });
    if (!user) {
      this.logger.warn(
        `Callback de avatar ignorado: no existe usuario con avatarId=${avatarId}`,
      );
      return { success: true };
    }

    if (user.avatarStatus !== AvatarStatus.PROCESSING) {
      this.logger.warn(
        `Callback de avatar ignorado: usuario ${user.id} está en estado ${user.avatarStatus}`,
      );
      return { success: true };
    }

    const expectedKey = `users/${user.id}/img-${avatarId}-avatar.webp`;
    if (avatarKey !== expectedKey) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'avatarKey inválido para este avatar',
      });
    }

    const previousAvatarKey = user.avatarKey;

    await this.user.update({
      where: { id: user.id },
      data: {
        avatarKey,
        avatarStatus: AvatarStatus.READY,
      },
    });

    if (previousAvatarKey && previousAvatarKey !== avatarKey) {
      await this.deleteObjectBestEffort(previousAvatarKey, 'avatar anterior');
    }

    this.logger.log(`Avatar READY para usuario ${user.id} (${avatarKey})`);
    return { success: true };
  }

  async reconcileAvatar(userId: string) {
    const user = await this.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${userId} not found`,
      });
    }

    if (user.avatarStatus !== AvatarStatus.PROCESSING || !user.avatarId) {
      return this.toUserResponse(user);
    }

    const processedKey = `users/${userId}/img-${user.avatarId}-avatar.webp`;
    if (!(await this.processedAvatarExists(processedKey))) {
      return this.toUserResponse(user);
    }

    const previousAvatarKey = user.avatarKey;
    const updated = await this.user.update({
      where: { id: userId },
      data: {
        avatarKey: processedKey,
        avatarStatus: AvatarStatus.READY,
      },
    });

    if (previousAvatarKey && previousAvatarKey !== processedKey) {
      await this.deleteObjectBestEffort(previousAvatarKey, 'avatar anterior');
    }

    this.logger.log(
      `Avatar READY al reconciliar para usuario ${userId} (${processedKey})`,
    );
    return this.toUserResponse(updated);
  }

  async removeUserObjects(userId: string) {
    const prefix = `users/${userId}/`;

    try {
      let continuationToken: string | undefined;
      do {
        const response = await this.s3.send(
          new ListObjectsV2Command({
            Bucket: this.bucket,
            Prefix: prefix,
            ContinuationToken: continuationToken,
          }),
        );

        const keys = (response.Contents ?? [])
          .map((object) => object.Key)
          .filter((key): key is string => Boolean(key));

        if (keys.length > 0) {
          await this.s3.send(
            new DeleteObjectsCommand({
              Bucket: this.bucket,
              Delete: {
                Objects: keys.map((Key) => ({ Key })),
                Quiet: true,
              },
            }),
          );
        }

        continuationToken = response.IsTruncated
          ? response.NextContinuationToken
          : undefined;
      } while (continuationToken);
    } catch (error) {
      this.logger.warn(
        `No se pudieron eliminar los objetos S3 del usuario ${userId}: ${error?.message}`,
      );
    }
  }

  private async processedAvatarExists(key: string): Promise<boolean> {
    try {
      await this.s3.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return true;
    } catch (error) {
      if (
        error?.$metadata?.httpStatusCode === HttpStatus.NOT_FOUND ||
        error?.name === 'NotFound' ||
        error?.name === 'NoSuchKey'
      ) {
        return false;
      }
      this.logger.warn(
        `No se pudo verificar si el WebP ${key} ya existe: ${error?.message}`,
      );
      return false;
    }
  }

  private async deleteObjectBestEffort(key: string, label: string) {
    try {
      await this.s3.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch (error) {
      this.logger.warn(
        `No se pudo eliminar ${label} ${key}: ${error?.message}`,
      );
    }
  }

  private toUserResponse(user: User) {
    const {
      id,
      name,
      email,
      role,
      createdAt,
      updatedAt,
      avatarKey,
      avatarStatus,
    } = user;
    return {
      id,
      name,
      email,
      role,
      createdAt,
      updatedAt,
      avatarUrl: buildAvatarUrl(avatarKey),
      avatarStatus: avatarStatus ?? null,
    };
  }
}
