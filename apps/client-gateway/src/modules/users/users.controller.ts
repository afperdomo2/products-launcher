import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { catchError, firstValueFrom } from 'rxjs';

import { Role } from '@app/common';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { Roles, User } from '../auth/decorators';
import { CurrentUser } from '../auth/interfaces/current-user.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserListResponseDto, UserResponseDto } from './entities/user.entity';

@Controller('users')
@ApiTags('Usuarios')
@ApiBearerAuth()
@Roles(Role.ADMIN)
export class UsersController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Crear un usuario 🔒',
    description:
      'Crea un nuevo usuario con nombre, correo electrónico, contraseña y rol (CUSTOMER por defecto). Solo administradores.',
  })
  @ApiCreatedResponse({
    description: 'Usuario creado exitosamente',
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
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  async create(@Body() createUser: CreateUserDto) {
    return firstValueFrom(this.client.send('users.create', createUser));
  }

  @Get()
  @ApiOperation({
    summary: 'Listar usuarios 🔒',
    description:
      'Devuelve los usuarios de forma paginada, ordenados por fecha de creación descendente. Solo administradores.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de usuarios',
    type: UserListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.client.send('users.findAll', pagination);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un usuario por ID 🔒',
    description:
      'Devuelve los datos de un usuario específico. Solo administradores.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del usuario (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Usuario encontrado',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  async findOne(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    try {
      return await firstValueFrom(this.client.send('users.findOne', { id }));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar un usuario 🔒',
    description:
      'Actualiza parcialmente los datos de un usuario (nombre, correo electrónico y/o rol). No permite quitar el rol al último administrador. Solo administradores.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del usuario (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Usuario actualizado exitosamente',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'El correo electrónico ya está registrado, se intenta degradar al último administrador o los datos son inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  async update(
    @Param('id', new ParseUUIDPipe({ version: '7' })) id: string,
    @Body() updateUser: UpdateUserDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('users.update', {
          id,
          ...updateUser,
        }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un usuario 🔒',
    description:
      'Elimina un usuario de forma permanente. No permite eliminarse a sí mismo ni al último administrador. Solo administradores.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del usuario (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  @ApiOkResponse({
    description: 'Usuario eliminado exitosamente',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Se intenta eliminar la propia cuenta o al último administrador',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  remove(
    @User() currentUser: CurrentUser,
    @Param('id', new ParseUUIDPipe({ version: '7' })) id: string,
  ) {
    return this.client
      .send('users.remove', { id, currentUserId: currentUser.id })
      .pipe(
        catchError((err) => {
          throw new RpcException(err);
        }),
      );
  }
}
