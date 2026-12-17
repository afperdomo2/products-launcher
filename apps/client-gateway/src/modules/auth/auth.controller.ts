import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Response } from 'express';

import { firstValueFrom } from 'rxjs';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { Services } from 'src/enums';
import { UserResponseDto } from '../users/entities/user.entity';
import { clearSessionCookies, setSessionCookies } from './cookies.util';
import { Public, Token, User } from './decorators';
import {
  ChangePasswordDto,
  LoginUserDto,
  RegisterUserDto,
  UpdateProfileDto,
} from './dto';
import { AuthResponseDto } from './entities/auth-response.dto';
import { CurrentUser } from './interfaces/current-user.interface';

@Controller('auth')
@ApiTags('Autenticación')
export class AuthController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({
    summary: 'Registrar un usuario',
    description:
      'Crea una cuenta nueva con rol CUSTOMER, inicia la sesión con una cookie HttpOnly y devuelve los datos del usuario. Endpoint público.',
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
  async registerUser(
    @Body() registerUser: RegisterUserDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await firstValueFrom(
        this.client.send('authRegister', registerUser),
      );
      setSessionCookies(response, result.sessionToken);
      return { user: result.user };
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Public()
  @Post('login')
  @ApiOperation({
    summary: 'Iniciar sesión',
    description:
      'Autentica al usuario con su correo electrónico y contraseña, inicia la sesión con una cookie HttpOnly y devuelve los datos del usuario. Endpoint público.',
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
  async loginUser(
    @Body() loginUser: LoginUserDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await firstValueFrom(
        this.client.send('auth.login.user', loginUser),
      );
      setSessionCookies(response, result.sessionToken);
      return { user: result.user };
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Public()
  @Get('has-system-user')
  @ApiOperation({
    summary: 'Consultar si existe un administrador',
    description:
      'Indica si ya existe al menos un usuario con rol ADMIN. Lo usa el frontend para redirigir al asistente de configuración inicial. Endpoint público.',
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

  @Public()
  @Post('setup')
  @ApiOperation({
    summary: 'Crear el primer administrador',
    description:
      'Crea el primer usuario con rol ADMIN, inicia la sesión con una cookie HttpOnly y devuelve los datos del usuario. Solo está disponible si todavía no existe un administrador; si ya existe, responde 400. Endpoint público.',
  })
  @ApiCreatedResponse({
    description: 'Usuario del sistema creado exitosamente',
    type: AuthResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El usuario del sistema ya existe o los datos son inválidos',
    type: ErrorResponseDto,
  })
  async setupUser(
    @Body() registerUser: RegisterUserDto,
    @Res({ passthrough: true }) response: Response,
  ) {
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
      const result = await firstValueFrom(
        this.client.send('auth.setup', registerUser),
      );
      setSessionCookies(response, result.sessionToken);
      return { user: result.user };
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Cerrar sesión',
    description:
      'Revoca la sesión actual en auth-ms y elimina la cookie de sesión. Requiere sesión válida y token CSRF en el header X-CSRF-Token.',
  })
  @ApiNoContentResponse({ description: 'Sesión cerrada exitosamente' })
  @ApiUnauthorizedResponse({
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  async logout(
    @Token() sessionToken: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      await firstValueFrom(this.client.send('auth.logout', sessionToken));
    } catch {
      // La cookie se limpia igualmente para no dejar la sesión en el navegador
    } finally {
      clearSessionCookies(response);
    }
  }

  @Get('me')
  @ApiOperation({
    summary: 'Obtener el usuario autenticado',
    description:
      'Devuelve los datos del usuario asociado a la cookie de sesión HttpOnly.',
  })
  @ApiOkResponse({
    description: 'Datos del usuario autenticado',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  async me(@User() user: CurrentUser) {
    try {
      return await firstValueFrom(
        this.client.send('users.findOne', { id: user.id }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Actualizar mi perfil',
    description:
      'Actualiza parcialmente los datos del usuario autenticado (nombre y/o correo electrónico). No permite cambiar la contraseña ni el rol. Requiere cookie de sesión y token CSRF.',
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
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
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

  @Patch('change-password')
  @ApiOperation({
    summary: 'Cambiar mi contraseña',
    description:
      'Cambia la contraseña del usuario autenticado. Requiere confirmar la contraseña actual; responde 400 si no coincide. Revoca las demás sesiones del usuario. Requiere cookie de sesión y token CSRF.',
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
    description: 'Sesión inválida o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  async changePassword(
    @User() user: CurrentUser,
    @Token() sessionToken: string,
    @Body() changePassword: ChangePasswordDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('auth.changePassword', {
          id: user.id,
          ...changePassword,
          sessionToken,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
