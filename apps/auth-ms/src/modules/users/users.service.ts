import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient, User } from '@prisma/auth-client';
import * as bcrypt from 'bcrypt';

import { PaginationDto } from '@app/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('UsersService');

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async create(createUser: CreateUserDto) {
    const { email, name, password } = createUser;
    try {
      const existingUser = await this.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new RpcException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'User already exists',
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await this.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
        },
      });
      return this.toUserResponse(user);
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      if (error?.code === 'P2002') {
        throw new RpcException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'User already exists',
        });
      }
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: error.message,
      });
    }
  }

  async findAll(pagination: PaginationDto) {
    const { limit, page } = pagination;

    const totalRows = await this.user.count();
    const totalPages = Math.ceil(totalRows / limit);

    const data = await this.user.findMany({
      take: limit,
      skip: (page - 1) * limit,
      orderBy: { createdAt: 'desc' },
    });
    return {
      meta: { page, totalRows, totalPages },
      data: data.map((user) => this.toUserResponse(user)),
    };
  }

  async findOne(id: string) {
    const user = await this.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${id} not found`,
      });
    }
    return this.toUserResponse(user);
  }

  async update(id: string, data: Omit<UpdateUserDto, 'id'>) {
    const user = await this.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${id} not found`,
      });
    }

    try {
      const updateData: {
        name?: string;
        email?: string;
        password?: string;
      } = {};

      if (data.name !== undefined) updateData.name = data.name;
      if (data.email !== undefined) updateData.email = data.email;
      if (data.password) {
        updateData.password = await bcrypt.hash(data.password, 10);
      }

      const updated = await this.user.update({
        where: { id },
        data: updateData,
      });
      return this.toUserResponse(updated);
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      if (error?.code === 'P2002') {
        throw new RpcException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'User already exists',
        });
      }
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: error.message,
      });
    }
  }

  async remove(id: string) {
    const user = await this.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${id} not found`,
      });
    }
    const deleted = await this.user.delete({ where: { id } });
    return this.toUserResponse(deleted);
  }

  private toUserResponse(user: User) {
    const { id, name, email, isSystemUser, createdAt, updatedAt } = user;
    return { id, name, email, isSystemUser, createdAt, updatedAt };
  }
}
