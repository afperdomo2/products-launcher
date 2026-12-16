import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { firstValueFrom } from 'rxjs';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { Services } from 'src/enums';
import { UserResponseDto } from '../users/entities/user.entity';
import { Token, User } from './decorators';
import {
  ChangePasswordDto,
  LoginUserDto,
  RegisterUserDto,
  UpdateProfileDto,
} from './dto';
import { AuthResponseDto } from './entities/auth-response.dto';
import { JwtAuthGuard } from './guards';
import { CurrentUser } from './interfaces/current-user.interface';

@Controller('auth')
@ApiTags('Autenticación')
export class AuthController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post('register')
  @ApiOperation({
    summary: 'Registrar un usuario',
    description:
      'Crea una cuenta nueva con nombre, correo electrónico y contraseña, y devuelve el usuario junto con un token JWT válido por 2 horas. Endpoint público.',
  })
  @ApiCreatedResponse({
    description: 'Usuario registrado exitosamente',
    type: AuthResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'El correo electrónico ya está registrado o los datos son inválidos',
    type: ErrorResponseDto,
  })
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
  @ApiOperation({
    summary: 'Iniciar sesión',
    description:
      'Autentica al usuario con su correo electrónico y contraseña y devuelve los datos del usuario junto con un token JWT válido por 2 horas. Endpoint público.',
  })
  @ApiOkResponse({
    description: 'Inicio de sesión exitoso',
    type: AuthResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Credenciales inválidas',
    type: ErrorResponseDto,
  })
  @HttpCode(HttpStatus.OK)
  async loginUser(@Body() loginUser: LoginUserDto) {
    return this.client.send('auth.login.user', loginUser);
  }

  @Get('has-system-user')
  @ApiOperation({
    summary: 'Consultar si existe el usuario del sistema',
    description:
      'Indica si ya existe al menos un usuario administrador del sistema. Lo usa el frontend para redirigir al asistente de configuración inicial. Endpoint público.',
  })
  @ApiOkResponse({
    description:
      'Devuelve true si el usuario del sistema ya existe, false en caso contrario',
    schema: { type: 'boolean', example: false },
  })
  async hasSystemUser() {
    try {
      return await firstValueFrom(this.client.send('auth.hasSystemUser', {}));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('setup')
  @ApiOperation({
    summary: 'Crear el primer usuario del sistema',
    description:
      'Crea el usuario administrador inicial. Solo está disponible si todavía no existe un usuario del sistema; si ya existe, responde 400. Endpoint público.',
  })
  @ApiCreatedResponse({
    description: 'Usuario del sistema creado exitosamente',
    type: AuthResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El usuario del sistema ya existe o los datos son inválidos',
    type: ErrorResponseDto,
  })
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
  @ApiOperation({
    summary: 'Verificar el token JWT',
    description:
      'Valida el token JWT enviado en el header Authorization y devuelve los datos del usuario junto con un token renovado. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Token válido: devuelve el usuario y el token renovado',
    type: AuthResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async verifyUser(@User() user: CurrentUser, @Token() token: string) {
    return this.client.send('auth.verify.user', token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({
    summary: 'Obtener el usuario autenticado',
    description:
      'Devuelve los datos del usuario asociado al token JWT enviado en el header Authorization. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Datos del usuario autenticado',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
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

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  @ApiOperation({
    summary: 'Actualizar mi perfil',
    description:
      'Actualiza parcialmente los datos del usuario autenticado (nombre y/o correo electrónico). No permite cambiar la contraseña. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Perfil actualizado exitosamente',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'El correo electrónico ya está registrado o los datos son inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async updateProfile(
    @User() user: CurrentUser,
    @Body() updateProfile: UpdateProfileDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('auth.updateProfile', {
          id: user.id,
          ...updateProfile,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  @ApiOperation({
    summary: 'Cambiar mi contraseña',
    description:
      'Cambia la contraseña del usuario autenticado. Requiere confirmar la contraseña actual; responde 400 si no coincide. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Contraseña actualizada exitosamente',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Contraseña actualizada correctamente',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description:
      'La contraseña actual es incorrecta, la nueva no cumple los requisitos o los datos son inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async changePassword(
    @User() user: CurrentUser,
    @Body() changePassword: ChangePasswordDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('auth.changePassword', {
          id: user.id,
          ...changePassword,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
