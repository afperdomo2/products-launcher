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

import { PaginationDto, Role } from '@app/common';
import { buildAvatarUrl } from '../avatars/avatar.utils';
import { AvatarsService } from '../avatars/avatars.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('UsersService');

  constructor(private readonly avatarsService: AvatarsService) {
    super();
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async create(createUser: CreateUserDto) {
    const { email, name, password, role } = createUser;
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
          role: role ?? Role.CUSTOMER,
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

    if (data.role !== undefined && data.role !== user.role) {
      await this.ensureAdminRemains(user.role, data.role);
    }

    try {
      const updateData: {
        name?: string;
        email?: string;
        role?: Role;
      } = {};

      if (data.name !== undefined) updateData.name = data.name;
      if (data.email !== undefined) updateData.email = data.email;
      if (data.role !== undefined) updateData.role = data.role;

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

  async remove(id: string, currentUserId?: string) {
    const user = await this.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${id} not found`,
      });
    }

    if (currentUserId && currentUserId === id) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'No puedes eliminar tu propia cuenta',
      });
    }

    if (user.role === Role.ADMIN) {
      const adminCount = await this.user.count({ where: { role: Role.ADMIN } });
      if (adminCount <= 1) {
        throw new RpcException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'No puedes eliminar al último administrador',
        });
      }
    }

    const deleted = await this.user.delete({ where: { id } });
    await this.avatarsService.removeUserObjects(id);
    return this.toUserResponse(deleted);
  }

  private async ensureAdminRemains(from: Role, to: Role) {
    if (from !== Role.ADMIN || to === Role.ADMIN) return;
    const adminCount = await this.user.count({ where: { role: Role.ADMIN } });
    if (adminCount <= 1) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'No puedes quitar el rol al último administrador',
      });
    }
  }

  private toUserResponse(user: User) {
    const {
      id,
      name,
      email,
      role,
      createdAt,
      updatedAt,
      avatarKey,
      avatarStatus,
    } = user;
    return {
      id,
      name,
      email,
      role,
      createdAt,
      updatedAt,
      avatarUrl: buildAvatarUrl(avatarKey),
      avatarStatus: avatarStatus ?? null,
    };
  }
}
