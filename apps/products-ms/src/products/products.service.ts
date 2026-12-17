import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient } from '@prisma/products-client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger('ProductsService');

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  create(createProduct: CreateProductDto) {
    return this.product.create({ data: createProduct });
  }

  async findAll(pagination: PaginationDto) {
    const { limit, page } = pagination;

    const where = { available: true };
    const totalRows = await this.product.count({ where });
    const totalPages = Math.ceil(totalRows / limit);

    const data = await this.product.findMany({
      where,
      take: limit,
      skip: (page - 1) * limit,
      orderBy: [{ available: 'desc' }, { id: 'desc' }],
    });
    return {
      meta: { page, totalRows, totalPages },
      data,
    };
  }

  async findAllAdmin(pagination: PaginationDto) {
    const { limit, page } = pagination;

    const totalRows = await this.product.count();
    const totalPages = Math.ceil(totalRows / limit);

    const data = await this.product.findMany({
      take: limit,
      skip: (page - 1) * limit,
      orderBy: [{ available: 'desc' }, { id: 'desc' }],
    });
    return {
      meta: { page, totalRows, totalPages },
      data,
    };
  }

  async findOne(id: string) {
    const product = await this.product.findUnique({
      where: { id, available: true },
    });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${id} not found`,
      });
    }
    return product;
  }

  async update(id: string, data: Omit<UpdateProductDto, 'id'>) {
    const product = await this.product.findUnique({
      where: { id },
    });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${id} not found`,
      });
    }
    return this.product.update({ where: { id }, data });
  }

  async remove(id: string) {
    const product = await this.product.findUnique({
      where: { id },
    });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${id} not found`,
      });
    }
    return this.product.delete({ where: { id } });
  }

  async validateProducts(ids: string[]) {
    ids = [...new Set(ids)];
    const products = await this.product.findMany({
      where: { id: { in: ids }, available: true },
    });
    if (products.length !== ids.length) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: 'Some products are not available',
      });
    }
    return products;
  }
}
