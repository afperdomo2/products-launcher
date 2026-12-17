import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { firstValueFrom } from 'rxjs';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { Services } from 'src/enums';
import { User } from '../auth/decorators';
import { CurrentUser } from '../auth/interfaces/current-user.interface';
import { UserResponseDto } from '../users/entities/user.entity';
import {
  ConfirmAvatarDto,
  PresignedAvatarDto,
  PresignedAvatarResponseDto,
} from './dto';

@Controller('users/me/avatar')
@ApiTags('Usuarios')
export class AvatarsController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post('presigned')
  @ApiOperation({
    summary: 'Generar URL prefirmada para subir mi avatar',
    description:
      'Devuelve una URL PUT temporal para subir una imagen JPG, PNG o WEBP (máx. 5 MB) directo a S3. Requiere cookie de sesión y token CSRF. Cualquier usuario autenticado puede subir su propia foto.',
  })
  @ApiCreatedResponse({
    description: 'URL prefirmada generada',
    type: PresignedAvatarResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Tipo de archivo o extensión inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Token CSRF inválido o ausente',
    type: ErrorResponseDto,
  })
  async presignAvatar(
    @User() user: CurrentUser,
    @Body() presignedAvatar: PresignedAvatarDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('avatars.presign', {
          userId: user.id,
          ...presignedAvatar,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirmar subida de mi avatar',
    description:
      'Verifica que el archivo exista en S3, pese máximo 5 MB y tenga un tipo permitido; marca el avatar como PROCESSING hasta que la Lambda genere el WebP. Requiere cookie de sesión y token CSRF.',
  })
  @ApiOkResponse({
    description: 'Avatar en procesamiento; devuelve el usuario actualizado',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'fileKey inválido, archivo inexistente, vacío o mayor a 5 MB',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Token CSRF inválido o ausente',
    type: ErrorResponseDto,
  })
  async confirmAvatar(
    @User() user: CurrentUser,
    @Body() confirmAvatar: ConfirmAvatarDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('avatars.confirm', {
          userId: user.id,
          ...confirmAvatar,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reconciliar el estado de mi avatar',
    description:
      'Si el avatar está en PROCESSING, verifica en S3 si la Lambda ya generó el WebP y lo marca READY. Sirve cuando el callback de la Lambda se perdió. Requiere cookie de sesión y token CSRF.',
  })
  @ApiOkResponse({
    description: 'Usuario actualizado (READY si el WebP ya existía)',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Token CSRF inválido o ausente',
    type: ErrorResponseDto,
  })
  async refreshAvatar(@User() user: CurrentUser) {
    try {
      return await firstValueFrom(
        this.client.send('avatars.refresh', { userId: user.id }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
