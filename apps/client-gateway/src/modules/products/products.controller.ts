import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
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
import { catchError, firstValueFrom } from 'rxjs';

import { Role } from '@app/common';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { Public, Roles } from '../auth/decorators';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  ProductListResponseDto,
  ProductResponseDto,
} from './entities/product.entity';

@Controller('products')
@ApiTags('Productos')
export class ProductsController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Roles(Role.ADMIN)
  @Post()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear un producto 🔒',
    description:
      'Crea un nuevo producto en el catálogo con nombre, descripción, precio y stock. Solo administradores.',
  })
  @ApiCreatedResponse({
    description: 'Producto creado exitosamente',
    type: ProductResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Los datos del producto son inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  async create(@Body() createProduct: CreateProductDto) {
    return this.client.send({ cmd: 'create' }, createProduct);
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Listar productos disponibles',
    description:
      'Devuelve los productos disponibles de forma paginada, ordenados por ID descendente. Endpoint público: no requiere autenticación.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de productos disponibles',
    type: ProductListResponseDto,
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.client.send({ cmd: 'findAll' }, pagination);
  }

  @Roles(Role.ADMIN)
  @Get('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar todos los productos 🔒',
    description:
      'Devuelve todos los productos, incluidos los no disponibles, de forma paginada. Solo administradores.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de todos los productos',
    type: ProductListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  findAllAdmin(@Query() pagination: PaginationDto) {
    return this.client.send({ cmd: 'findAllAdmin' }, pagination);
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un producto por ID',
    description:
      'Devuelve un producto disponible específico. Endpoint público: no requiere autenticación.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del producto (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Producto encontrado',
    type: ProductResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Producto no encontrado o no disponible',
    type: ErrorResponseDto,
  })
  async findOne(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    try {
      return await firstValueFrom(this.client.send({ cmd: 'findOne' }, { id }));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar un producto 🔒',
    description:
      'Actualiza parcialmente los datos de un producto, incluida su disponibilidad. Solo administradores.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del producto (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Producto actualizado exitosamente',
    type: ProductResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Los datos del producto son inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Producto no encontrado',
    type: ErrorResponseDto,
  })
  async update(
    @Param('id', new ParseUUIDPipe({ version: '7' })) id: string,
    @Body() updateProduct: UpdateProductDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send({ cmd: 'update' }, { id, ...updateProduct }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Eliminar un producto 🔒',
    description:
      'Elimina un producto del catálogo y devuelve los datos del producto eliminado. Solo administradores.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del producto (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Producto eliminado exitosamente',
    type: ProductResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Producto no encontrado',
    type: ErrorResponseDto,
  })
  remove(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    return this.client.send({ cmd: 'remove' }, { id }).pipe(
      catchError((err) => {
        throw new RpcException(err);
      }),
    );
  }
}
