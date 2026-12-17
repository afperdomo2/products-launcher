import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { PrismaClient } from '@prisma/orders-client';
import { firstValueFrom } from 'rxjs';

import { Role } from '@app/common';
import { Services } from 'src/enums';
import {
  ChangeOrderStatusDto,
  CreateOrderDto,
  FilterOrdersDto,
  FindOneOrderDto,
  PaidOrderDto,
} from './dto';
import { OrderPayment, OrderWithProducts, PaymentCreated } from './interfaces';

@Injectable()
export class OrdersService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger('OrdersService');

  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {
    super();
  }

  onModuleInit() {
    this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  async create(createOrder: CreateOrderDto) {
    try {
      const { items: orderItems, userId } = createOrder;

      const productIds = orderItems.map((item) => item.productId);
      const products = await firstValueFrom(
        this.client.send({ cmd: 'validateProducts' }, productIds),
      );

      for (const orderItem of orderItems) {
        const product = products.find((p: any) => p.id === orderItem.productId);
        if (!product) {
          throw new RpcException({
            statusCode: HttpStatus.NOT_FOUND,
            message: `Product #${orderItem.productId} not found`,
          });
        }
        if (product.stock < orderItem.quantity) {
          throw new RpcException({
            statusCode: HttpStatus.BAD_REQUEST,
            message: `Insufficient stock for product "${product.name}". Available: ${product.stock}, requested: ${orderItem.quantity}`,
          });
        }
      }

      const totalAmount = orderItems.reduce((acc, orderItem) => {
        const price = products.find(
          (p: any) => p.id === orderItem.productId,
        ).price;
        return acc + price * orderItem.quantity;
      }, 0);

      const totalItems = orderItems.reduce((acc, orderItem) => {
        return acc + orderItem.quantity;
      }, 0);

      const createOrderItems = orderItems.map((item) => ({
        quantity: item.quantity,
        productId: item.productId,
        price: products.find((p: any) => p.id === item.productId).price,
      }));

      const order = await this.order.create({
        data: {
          userId,
          totalAmount,
          totalItems,
          OrderItem: {
            createMany: { data: createOrderItems },
          },
        },
        include: {
          OrderItem: {
            select: { price: true, quantity: true, productId: true },
          },
        },
      });
      return {
        ...order,
        OrderItem: order.OrderItem.map((item) => ({
          ...item,
          product: products.find((p: any) => p.id === item.productId).name,
        })),
      };
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: error.message,
      });
    }
  }

  async findAll(filters: FilterOrdersDto) {
    const { limit, page, status, userId, role } = filters;

    const where: { status?: FilterOrdersDto['status']; userId?: string } = {
      status,
    };
    if (role !== Role.ADMIN) {
      where.userId = userId ?? '00000000-0000-0000-0000-000000000000';
    }

    const totalRows = await this.order.count({ where });
    const totalPages = Math.ceil(totalRows / limit);

    const data = await this.order.findMany({
      where,
      take: limit,
      skip: (page - 1) * limit,
      orderBy: { createdAt: 'desc' },
    });
    return {
      meta: { page, totalRows, totalPages },
      data,
    };
  }

  async findOne(findOneOrder: FindOneOrderDto) {
    const { id, userId, role } = findOneOrder;
    const order = await this.order.findUnique({
      where: { id },
      include: {
        OrderItem: {
          select: { productId: true, price: true, quantity: true },
        },
        PaidOrder: {
          select: { paymentId: true, totalPaid: true, currency: true },
        },
      },
    });
    if (!order || (role !== Role.ADMIN && order.userId !== userId)) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: 'Order not found',
      });
    }
    const productIds = order.OrderItem.map((item) => item.productId);
    const products = await firstValueFrom(
      this.client.send({ cmd: 'validateProducts' }, productIds),
    );
    return {
      ...order,
      OrderItem: order.OrderItem.map((item) => ({
        ...item,
        product: products.find((p: any) => p.id === item.productId).name,
      })),
    };
  }

  async changeStatus(changeOrderStatus: ChangeOrderStatusDto) {
    const { id, status } = changeOrderStatus;
    // Bypassa el filtro de pertenencia: el cambio de estado es solo ADMIN.
    const order = await this.findOne({ id, role: Role.ADMIN });
    if (order.status === status) {
      return order;
    }
    return this.order.update({
      where: { id },
      data: { status },
    });
  }

  async createPaymentOrder(order: OrderWithProducts): Promise<PaymentCreated> {
    const newOrder: OrderPayment = {
      orderId: order.id,
      currency: 'USD',
      items: order.OrderItem.map((item) => ({
        name: item.product,
        quantity: item.quantity,
        price: item.price,
      })),
    };
    const response: PaymentCreated = { url: null };
    try {
      const { url } = await firstValueFrom(
        this.client.send('create.order', newOrder),
      );
      response.url = url;
    } catch (error) {
      this.logger.error(error);
      response.message = error.message;
    }
    return response;
  }

  async processPaidOrder(paidOrder: PaidOrderDto) {
    const { orderId, paymentId, totalPaid, currency } = paidOrder;
    await this.order.update({
      where: { id: orderId },
      data: {
        status: 'PAID',
        paid: true,
        PaidOrder: {
          create: { paymentId, totalPaid, currency },
        },
      },
    });
    this.logger.log('Order updated to PAID');
  }
}
