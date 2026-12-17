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
import { createHash, randomBytes } from 'crypto';

import { Role } from '@app/common';
import { envs } from 'src/config';
import { buildAvatarUrl } from '../avatars/avatar.utils';
import { LoginUserDto, RegisterUserDto } from './dto';

@Injectable()
export class AuthService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('AuthService');

  private readonly dayInMs = 24 * 60 * 60 * 1000;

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
        sessionToken: await this.createSession(user.id),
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
      return {
        user: userResponse,
        sessionToken: await this.createSession(user.id),
      };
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

  async verifySession(sessionToken: string) {
    try {
      if (!sessionToken) {
        throw new RpcException({
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid session',
        });
      }

      const tokenHash = this.hashToken(sessionToken);
      const session = await this.session.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      const now = new Date();
      if (
        !session ||
        session.revokedAt ||
        session.expiresAt.getTime() <= now.getTime()
      ) {
        throw new RpcException({
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid session',
        });
      }

      // La sesión incluye al usuario actual para que los cambios de rol y las
      // cuentas eliminadas tengan efecto inmediato.
      const idleExpiresAt = new Date(
        now.getTime() + envs.sessionTtlDays * this.dayInMs,
      );
      const absoluteExpiresAt = new Date(
        session.createdAt.getTime() + envs.sessionMaxDays * this.dayInMs,
      );
      const expiresAt =
        idleExpiresAt < absoluteExpiresAt ? idleExpiresAt : absoluteExpiresAt;

      await this.session.update({
        where: { id: session.id },
        data: { lastUsedAt: now, expiresAt },
      });

      return { user: this.toUserResponse(session.user) };
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      throw new RpcException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Invalid session',
      });
    }
  }

  async revokeSession(sessionToken: string) {
    if (!sessionToken) {
      return { message: 'Sesión cerrada correctamente' };
    }

    await this.session.updateMany({
      where: { tokenHash: this.hashToken(sessionToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Sesión cerrada correctamente' };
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
    data: {
      currentPassword: string;
      newPassword: string;
      sessionToken?: string;
    },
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

    const currentTokenHash = data.sessionToken
      ? this.hashToken(data.sessionToken)
      : undefined;
    await this.session.updateMany({
      where: {
        userId: id,
        revokedAt: null,
        ...(currentTokenHash ? { tokenHash: { not: currentTokenHash } } : {}),
      },
      data: { revokedAt: new Date() },
    });

    return { message: 'Contraseña actualizada correctamente' };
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

  private async createSession(userId: string) {
    const sessionToken = randomBytes(32).toString('base64url');
    const now = new Date();
    const ttlMs = envs.sessionTtlDays * this.dayInMs;
    const maxMs = envs.sessionMaxDays * this.dayInMs;
    const expiresAt = new Date(now.getTime() + Math.min(ttlMs, maxMs));

    await this.session.create({
      data: {
        userId,
        tokenHash: this.hashToken(sessionToken),
        lastUsedAt: now,
        expiresAt,
      },
    });

    return sessionToken;
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  async hasSystemUser() {
    const count = await this.user.count({
      where: { role: Role.ADMIN },
    });
    return count > 0;
  }
}
