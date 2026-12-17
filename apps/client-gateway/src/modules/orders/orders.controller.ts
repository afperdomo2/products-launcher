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
import { firstValueFrom } from 'rxjs';

import { Role } from '@app/common';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { Roles, User } from '../auth/decorators';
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

  @Roles(Role.CUSTOMER)
  @Post()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear un pedido 👤',
    description:
      'Crea una orden con estado inicial PENDING y los ítems indicados. El usuario se toma del token JWT; valida que los productos existan y tengan stock suficiente. Solo clientes.',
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
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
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

  @Get()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar pedidos',
    description:
      'Devuelve los pedidos de forma paginada, ordenados por fecha de creación descendente, con filtro opcional por estado. Un CUSTOMER solo ve sus propios pedidos; un ADMIN ve todos.',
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
  async findAll(@User() user: CurrentUser, @Query() filters: FilterOrdersDto) {
    try {
      return await firstValueFrom(
        this.client.send('findAll', {
          ...filters,
          userId: user.id,
          role: user.role,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Get('status/:status')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar pedidos por estado',
    description:
      'Devuelve los pedidos de un estado específico de forma paginada. Un CUSTOMER solo ve sus propios pedidos; un ADMIN ve todos.',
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
    @User() user: CurrentUser,
    @Param() statusDto: StatusDto,
    @Query() pagination: PaginationDto,
  ) {
    return this.client.send('findAll', {
      status: statusDto.status,
      ...pagination,
      userId: user.id,
      role: user.role,
    });
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener un pedido por ID',
    description:
      'Devuelve el detalle de un pedido, incluidos sus ítems con el nombre del producto y los datos del pago si está pagado. Un CUSTOMER solo puede consultar sus propios pedidos.',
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
  async findOne(
    @User() user: CurrentUser,
    @Param('id', new ParseUUIDPipe({ version: '7' })) id: string,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('findOne', {
          id,
          userId: user.id,
          role: user.role,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cambiar el estado de un pedido 🔒',
    description:
      'Actualiza el estado de un pedido. Si el estado enviado es igual al actual, devuelve el pedido sin cambios. Solo administradores.',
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
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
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
