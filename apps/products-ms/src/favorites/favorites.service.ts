import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient } from '@prisma/products-client';

import { CreateFavoriteDto, FavoritePaginationDto } from './dto';

@Injectable()
export class FavoritesService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger('FavoritesService');

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  async findAll(pagination: FavoritePaginationDto) {
    const { limit, page, userId } = pagination;

    const totalRows = await this.favorite.count({ where: { userId } });
    const totalPages = Math.ceil(totalRows / limit);

    const data = await this.favorite.findMany({
      where: { userId },
      take: limit,
      skip: (page - 1) * limit,
      orderBy: { createdAt: 'desc' },
      include: { Product: true },
    });

    return {
      meta: { page, totalRows, totalPages },
      data: data.map((favorite) => ({
        id: favorite.id,
        productId: favorite.productId,
        createdAt: favorite.createdAt,
        product: favorite.Product,
      })),
    };
  }

  async findIds(userId: string) {
    const favorites = await this.favorite.findMany({
      where: { userId },
      select: { productId: true },
    });
    return favorites.map((favorite) => favorite.productId);
  }

  async add(createFavorite: CreateFavoriteDto) {
    const { userId, productId } = createFavorite;

    const product = await this.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${productId} not found`,
      });
    }

    return this.favorite.upsert({
      where: { userId_productId: { userId, productId } },
      update: {},
      create: { userId, productId },
    });
  }

  async remove(userId: string, productId: string) {
    const { count } = await this.favorite.deleteMany({
      where: { userId, productId },
    });
    return { removed: count > 0 };
  }

  async merge(userId: string, productIds: string[]) {
    const uniqueIds = [...new Set(productIds)];

    const availableProducts = await this.product.findMany({
      where: { id: { in: uniqueIds }, available: true },
      select: { id: true },
    });

    if (availableProducts.length > 0) {
      await this.favorite.createMany({
        data: availableProducts.map((product) => ({
          userId,
          productId: product.id,
        })),
        skipDuplicates: true,
      });
    }

    return this.findIds(userId);
  }
}
