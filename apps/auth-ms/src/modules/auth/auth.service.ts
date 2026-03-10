import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { Collection, Db, MongoClient, ObjectId } from 'mongodb';

import { envs } from 'src/config';
import { LoginUserDto, RegisterUserDto } from './dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

export interface User {
  _id?: ObjectId;
  id: string;
  name: string;
  email: string;
  password: string;
  isSystemUser: boolean;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private client: MongoClient;
  private db: Db;
  private users: Collection<User>;

  constructor(private readonly jwtService: JwtService) {}

  private readonly logger = new Logger('AuthService');

  async onModuleInit() {
    this.client = new MongoClient(envs.databaseUrl);
    await this.client.connect();
    this.db = this.client.db();
    this.users = this.db.collection<User>('users');
    this.logger.log('💎 Connected to the database');
  }

  async registerUser(
    registerUser: RegisterUserDto,
    isSystemUser: boolean = false,
  ) {
    const { email, name, password } = registerUser;
    const user = await this.users.findOne({ email });
    if (user) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'User already exists',
      });
    }
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const now = new Date();
      const result = await this.users.insertOne({
        id: new ObjectId().toString(),
        email,
        name,
        password: hashedPassword,
        isSystemUser,
        createdAt: now,
        updatedAt: now,
      });
      const newUser = await this.users.findOne({ _id: result.insertedId });
      if (!newUser) throw new Error('User creation failed');
      const userResponse = { ...newUser, id: newUser._id!.toString() };
      delete userResponse.password;
      return {
        user: userResponse,
        token: await this.signJwt(userResponse),
      };
    } catch (error) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: error.message,
      });
    }
  }

  async loginUser(loginUser: LoginUserDto) {
    const { email, password } = loginUser;
    try {
      const user = await this.users.findOne({ email });
      if (!user) {
        throw new RpcException('Invalid credentials');
      }
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new RpcException('Invalid credentials');
      }
      const userResponse = { ...user, id: user._id!.toString() };
      delete userResponse.password;
      const token = await this.signJwt(userResponse);
      return { user: userResponse, token };
    } catch (error) {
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

  private async signJwt(user: Partial<User>) {
    const { id, email, name } = user;
    const payload: JwtPayload = { id: id!, email: email!, name: name! };
    return this.jwtService.sign(payload);
  }

  async hasSystemUser() {
    const count = await this.users.countDocuments({ isSystemUser: true });
    return count > 0;
  }

  async onModuleDestroy() {
    await this.client.close();
  }
}
