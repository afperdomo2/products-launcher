import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient, User } from '@prisma/auth-client';
import * as bcrypt from 'bcrypt';

import { Role } from '@app/common';
import { envs } from 'src/config';
import { LoginUserDto, RegisterUserDto } from './dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(private readonly jwtService: JwtService) {
    super();
  }

  private readonly logger = new Logger('AuthService');

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async registerUser(
    registerUser: RegisterUserDto,
    role: Role = Role.CUSTOMER,
  ) {
    const { email, name, password } = registerUser;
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
          role,
        },
      });

      const userResponse = this.toUserResponse(user);
      return {
        user: userResponse,
        token: await this.signJwt(userResponse),
      };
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

  async loginUser(loginUser: LoginUserDto) {
    const { email, password } = loginUser;
    try {
      const user = await this.user.findUnique({ where: { email } });
      if (!user) {
        throw new RpcException({
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid credentials',
        });
      }
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new RpcException({
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid credentials',
        });
      }
      const userResponse = this.toUserResponse(user);
      const token = await this.signJwt(userResponse);
      return { user: userResponse, token };
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      throw new RpcException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: error.message,
      });
    }
  }

  async verifyUser(token: string) {
    try {
      const { id } = this.jwtService.verify(token, {
        secret: envs.jwtSecret,
      });

      // Se consulta la base para que los cambios de rol y las cuentas
      // eliminadas tengan efecto inmediato, sin esperar a que expire el token.
      const user = await this.user.findUnique({ where: { id } });
      if (!user) {
        throw new RpcException({
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid token',
        });
      }

      const userResponse = this.toUserResponse(user);
      return {
        user: userResponse,
        token: await this.signJwt(userResponse),
      };
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      throw new RpcException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Invalid token',
      });
    }
  }

  async updateProfile(id: string, data: { name?: string; email?: string }) {
    const user = await this.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${id} not found`,
      });
    }

    try {
      const updateData: { name?: string; email?: string } = {};

      if (data.name !== undefined) updateData.name = data.name;
      if (data.email !== undefined && data.email !== user.email) {
        const existingUser = await this.user.findUnique({
          where: { email: data.email },
        });
        if (existingUser) {
          throw new RpcException({
            statusCode: HttpStatus.BAD_REQUEST,
            message: 'El correo electrónico ya está registrado',
          });
        }
        updateData.email = data.email;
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
          message: 'El correo electrónico ya está registrado',
        });
      }
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: error.message,
      });
    }
  }

  async changePassword(
    id: string,
    data: { currentPassword: string; newPassword: string },
  ) {
    const user = await this.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `User #${id} not found`,
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      data.currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'La contraseña actual es incorrecta',
      });
    }

    const isSamePassword = await bcrypt.compare(
      data.newPassword,
      user.password,
    );
    if (isSamePassword) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'La nueva contraseña debe ser diferente a la actual',
      });
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 10);
    await this.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    return { message: 'Contraseña actualizada correctamente' };
  }

  private toUserResponse(user: User) {
    const { id, name, email, role, createdAt, updatedAt } = user;
    return { id, name, email, role, createdAt, updatedAt };
  }

  private async signJwt(user: {
    id: string;
    email: string;
    name: string;
    role: Role;
  }) {
    const { id, email, name, role } = user;
    const payload: JwtPayload = { id, email, name, role };
    return this.jwtService.sign(payload);
  }

  async hasSystemUser() {
    const count = await this.user.count({
      where: { role: Role.ADMIN },
    });
    return count > 0;
  }
}
