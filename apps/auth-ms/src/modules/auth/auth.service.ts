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
    isSystemUser: boolean = false,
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
          isSystemUser,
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
      const { id, email, name } = this.jwtService.verify(token, {
        secret: envs.jwtSecret,
      });
      const user = { id, email, name };
      return {
        user,
        token: await this.signJwt(user),
      };
    } catch (error) {
      throw new RpcException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Invalid token',
      });
    }
  }

  private toUserResponse(user: User) {
    const { id, name, email, isSystemUser, createdAt, updatedAt } = user;
    return { id, name, email, isSystemUser, createdAt, updatedAt };
  }

  private async signJwt(user: { id: string; email: string; name: string }) {
    const { id, email, name } = user;
    const payload: JwtPayload = { id, email, name };
    return this.jwtService.sign(payload);
  }

  async hasSystemUser() {
    const count = await this.user.count({
      where: { isSystemUser: true },
    });
    return count > 0;
  }
}
