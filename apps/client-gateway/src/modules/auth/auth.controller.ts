import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { firstValueFrom } from 'rxjs';
import { Services } from 'src/enums';
import { Token, User } from './decorators';
import { LoginUserDto, RegisterUserDto } from './dto';
import { JwtAuthGuard } from './guards';
import { CurrentUser } from './interfaces/current-user.interface';

@Controller('auth')
@ApiTags('Auth')
export class AuthController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiCreatedResponse({ description: 'User registered successfully' })
  @ApiBadRequestResponse({ description: 'User with this email already exists' })
  async registerUser(@Body() registerUser: RegisterUserDto) {
    try {
      return await firstValueFrom(
        this.client.send('authRegister', registerUser),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('login')
  @ApiOperation({ summary: 'Login a user' })
  @ApiOkResponse({ description: 'User logged in successfully' })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  @HttpCode(HttpStatus.OK)
  async loginUser(@Body() loginUser: LoginUserDto) {
    return this.client.send('auth.login.user', loginUser);
  }

  @Get('has-system-user')
  @ApiOperation({ summary: 'Check if system user exists' })
  @ApiOkResponse({ description: 'Returns true if system user exists' })
  async hasSystemUser() {
    try {
      return await firstValueFrom(this.client.send('auth.hasSystemUser', {}));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('setup')
  @ApiOperation({ summary: 'Create first system user' })
  @ApiCreatedResponse({ description: 'System user created successfully' })
  @ApiBadRequestResponse({ description: 'System user already exists' })
  async setupUser(@Body() registerUser: RegisterUserDto) {
    try {
      const hasSystemUser = await firstValueFrom(
        this.client.send('auth.hasSystemUser', {}),
      );
      if (hasSystemUser) {
        throw new RpcException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'System user already exists',
        });
      }
      return await firstValueFrom(this.client.send('auth.setup', registerUser));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get('verify')
  @ApiOperation({ summary: 'Verify user' })
  @ApiOkResponse({ description: 'User verified successfully' })
  @ApiUnauthorizedResponse({ description: 'Invalid token' })
  @ApiBearerAuth()
  async verifyUser(@User() user: CurrentUser, @Token() token: string) {
    return this.client.send('auth.verify.user', token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated user' })
  @ApiOkResponse({ description: 'Authenticated user returned successfully' })
  @ApiUnauthorizedResponse({ description: 'Invalid token' })
  @ApiBearerAuth()
  async me(@User() user: CurrentUser) {
    try {
      return await firstValueFrom(
        this.client.send('users.findOne', { id: user.id }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
