import {
  Body,
  Controller,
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
import { firstValueFrom } from 'rxjs';

import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { JwtAuthGuard } from '../auth/guards';
import { User } from '../auth/decorators';
import { CurrentUser } from '../auth/interfaces/current-user.interface';
import { CreateOrderDto } from './dto/create-order.dto';
import { FilterOrdersDto } from './dto/filter-orders.dto';
import { StatusDto } from './dto/status.dto';
import {
  OrderListResponseDto,
  OrderResponseDto,
} from './entities/order.entity';
import { OrderStatus } from './enums/order.enum';

@Controller('orders')
@ApiTags('Pedidos')
export class OrdersController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiOperation({
    summary: 'Crear un pedido',
    description:
      'Crea una orden con estado inicial PENDING y los ítems indicados. El usuario se toma del token JWT; valida que los productos existan y tengan stock suficiente. Requiere JWT.',
  })
  @ApiCreatedResponse({
    description: 'Pedido creado exitosamente',
    type: OrderResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Los datos son inválidos o no hay stock suficiente',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Alguno de los productos no existe o no está disponible',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  create(@User() user: CurrentUser, @Body() createOrder: CreateOrderDto) {
    const orderWithUser = {
      ...createOrder,
      userId: user.id,
    };
    return this.client.send('create', orderWithUser);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiOperation({
    summary: 'Listar pedidos',
    description:
      'Devuelve los pedidos de forma paginada, ordenados por fecha de creación descendente, con filtro opcional por estado. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de pedidos',
    type: OrderListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Parámetros de filtro o paginación inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async findAll(@Query() filters: FilterOrdersDto) {
    try {
      return await firstValueFrom(this.client.send('findAll', filters));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get('status/:status')
  @ApiOperation({
    summary: 'Listar pedidos por estado',
    description:
      'Devuelve los pedidos de un estado específico de forma paginada. Requiere JWT.',
  })
  @ApiParam({
    name: 'status',
    description: 'Estado por el que filtrar los pedidos',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  @ApiOkResponse({
    description: 'Listado paginado de pedidos con el estado indicado',
    type: OrderListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Estado o parámetros de paginación inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async findAllByStatus(
    @Param() statusDto: StatusDto,
    @Query() pagination: PaginationDto,
  ) {
    return this.client.send('findAll', {
      status: statusDto.status,
      ...pagination,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un pedido por ID',
    description:
      'Devuelve el detalle de un pedido, incluidos sus ítems con el nombre del producto y los datos del pago si está pagado. Requiere JWT.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del pedido (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Pedido encontrado',
    type: OrderResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Pedido no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async findOne(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    try {
      return await firstValueFrom(this.client.send('findOne', { id }));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  @ApiOperation({
    summary: 'Cambiar el estado de un pedido',
    description:
      'Actualiza el estado de un pedido. Si el estado enviado es igual al actual, devuelve el pedido sin cambios. Requiere JWT.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del pedido (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Estado del pedido actualizado',
    type: OrderResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Estado inválido',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Pedido no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  changeStatus(
    @Param('id', new ParseUUIDPipe({ version: '7' })) id: string,
    @Body() statusDto: StatusDto,
  ) {
    try {
      return this.client.send('changeStatus', {
        id,
        status: statusDto.status,
      });
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
