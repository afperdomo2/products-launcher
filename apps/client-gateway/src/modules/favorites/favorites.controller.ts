import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';

import { Role } from '@app/common';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { Roles, User } from '../auth/decorators';
import { CurrentUser } from '../auth/interfaces/current-user.interface';
import { CreateFavoriteDto } from './dto/create-favorite.dto';
import { MergeFavoritesDto } from './dto/merge-favorites.dto';
import {
  FavoriteListResponseDto,
  FavoriteResponseDto,
} from './entities/favorite.entity';

@Controller('favorites')
@ApiTags('Favoritos')
@ApiBearerAuth()
@Roles(Role.CUSTOMER)
export class FavoritesController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Listar mis productos favoritos 👤',
    description:
      'Devuelve los productos favoritos del usuario autenticado de forma paginada, ordenados por fecha de creación descendente. Solo clientes.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de favoritos',
    type: FavoriteListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
    type: ErrorResponseDto,
  })
  findAll(@User() user: CurrentUser, @Query() pagination: PaginationDto) {
    return this.client.send('favorites.findAll', {
      userId: user.id,
      ...pagination,
    });
  }

  @Get('ids')
  @ApiOperation({
    summary: 'Listar IDs de mis productos favoritos 👤',
    description:
      'Devuelve los IDs de los productos favoritos del usuario autenticado. Se usa para pintar el corazón en el catálogo. Solo clientes.',
  })
  @ApiOkResponse({
    description: 'IDs de los productos favoritos',
    schema: {
      type: 'array',
      items: { type: 'string', format: 'uuid' },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
    type: ErrorResponseDto,
  })
  findIds(@User() user: CurrentUser) {
    return this.client.send('favorites.ids', { userId: user.id });
  }

  @Post()
  @ApiOperation({
    summary: 'Agregar un producto a favoritos 👤',
    description:
      'Marca un producto como favorito del usuario autenticado. Es idempotente: si ya era favorito, devuelve el favorito existente. Solo clientes.',
  })
  @ApiCreatedResponse({
    description: 'Favorito creado (o ya existente)',
    type: FavoriteResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Producto no encontrado',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
    type: ErrorResponseDto,
  })
  async add(
    @User() user: CurrentUser,
    @Body() createFavorite: CreateFavoriteDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('favorites.add', {
          userId: user.id,
          ...createFavorite,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Delete(':productId')
  @ApiOperation({
    summary: 'Quitar un producto de favoritos 👤',
    description:
      'Elimina el producto de los favoritos del usuario autenticado. Si no era favorito, responde sin error. Solo clientes.',
  })
  @ApiParam({
    name: 'productId',
    description: 'ID del producto (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Favorito eliminado',
    schema: {
      type: 'object',
      properties: { removed: { type: 'boolean', example: true } },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
    type: ErrorResponseDto,
  })
  async remove(
    @User() user: CurrentUser,
    @Param('productId', new ParseUUIDPipe({ version: '7' }))
    productId: string,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('favorites.remove', {
          userId: user.id,
          productId,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('merge')
  @ApiOperation({
    summary: 'Fusionar favoritos locales 👤',
    description:
      'Fusiona los favoritos guardados en el navegador (invitado) con los del usuario autenticado. Los productos inexistentes o no disponibles se ignoran. Es idempotente. Solo clientes.',
  })
  @ApiCreatedResponse({
    description: 'IDs finales de los productos favoritos',
    schema: {
      type: 'array',
      items: { type: 'string', format: 'uuid' },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
    type: ErrorResponseDto,
  })
  async merge(
    @User() user: CurrentUser,
    @Body() mergeFavorites: MergeFavoritesDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('favorites.merge', {
          userId: user.id,
          ...mergeFavorites,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
