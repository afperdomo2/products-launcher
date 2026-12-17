import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { firstValueFrom } from 'rxjs';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { Services } from 'src/enums';
import { Public } from '../auth/decorators';
import { InternalApiKeyGuard } from '../auth/guards';
import { ProcessedAvatarDto } from './dto';

@Controller('internal/avatars')
@ApiTags('Imágenes (interno)')
@Public()
@UseGuards(InternalApiKeyGuard)
export class InternalAvatarsController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Patch(':avatarId/processed')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Callback interno de Lambda: avatar procesado',
    description:
      'Marca el avatar como READY cuando la Lambda ya subió el WebP a S3. No usa sesión de usuario: requiere el header X-Internal-Api-Key.',
  })
  @ApiHeader({
    name: 'X-Internal-Api-Key',
    description: 'Secreto compartido con la Lambda (INTERNAL_API_KEY)',
    required: true,
  })
  @ApiNoContentResponse({ description: 'Avatar procesado correctamente' })
  @ApiBadRequestResponse({
    description: 'avatarKey inválido o datos inválidos',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Header X-Internal-Api-Key ausente o inválido',
    type: ErrorResponseDto,
  })
  async markAsProcessed(
    @Param('avatarId', new ParseUUIDPipe({ version: '7' })) avatarId: string,
    @Body() processedAvatar: ProcessedAvatarDto,
  ) {
    try {
      await firstValueFrom(
        this.client.send('avatars.processed', {
          avatarId,
          avatarKey: processedAvatar.avatarKey,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
