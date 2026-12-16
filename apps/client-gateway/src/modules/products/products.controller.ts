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
  UseGuards,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { catchError, firstValueFrom } from 'rxjs';

import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { JwtAuthGuard } from '../auth/guards';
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

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiOperation({
    summary: 'Crear un producto',
    description:
      'Crea un nuevo producto en el catálogo con nombre, descripción, precio y stock. Requiere JWT.',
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
  @ApiBearerAuth()
  async create(@Body() createProduct: CreateProductDto) {
    return this.client.send({ cmd: 'create' }, createProduct);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiOperation({
    summary: 'Listar productos',
    description:
      'Devuelve los productos de forma paginada, ordenados por disponibilidad y luego por ID descendente. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de productos',
    type: ProductListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  findAll(@Query() pagination: PaginationDto) {
    return this.client.send({ cmd: 'findAll' }, pagination);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un producto por ID',
    description: 'Devuelve un producto disponible específico. Requiere JWT.',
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
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Producto no encontrado o no disponible',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async findOne(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    try {
      return await firstValueFrom(this.client.send({ cmd: 'findOne' }, { id }));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar un producto',
    description:
      'Actualiza parcialmente los datos de un producto, incluida su disponibilidad. Requiere JWT.',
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
  @ApiNotFoundResponse({
    description: 'Producto no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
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

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un producto',
    description:
      'Elimina un producto del catálogo y devuelve los datos del producto eliminado. Requiere JWT.',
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
  @ApiNotFoundResponse({
    description: 'Producto no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  remove(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    return this.client.send({ cmd: 'remove' }, { id }).pipe(
      catchError((err) => {
        throw new RpcException(err);
      }),
    );
  }
}
