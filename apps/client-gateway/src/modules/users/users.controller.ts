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
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { catchError, firstValueFrom } from 'rxjs';

import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Services } from 'src/enums';
import { JwtAuthGuard } from '../auth/guards';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserListResponseDto, UserResponseDto } from './entities/user.entity';

@Controller('users')
@ApiTags('Usuarios')
export class UsersController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiOperation({
    summary: 'Crear un usuario',
    description:
      'Crea un nuevo usuario con nombre, correo electrónico y contraseña. Requiere JWT.',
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
  @ApiBearerAuth()
  async create(@Body() createUser: CreateUserDto) {
    return firstValueFrom(this.client.send('users.create', createUser));
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiOperation({
    summary: 'Listar usuarios',
    description:
      'Devuelve los usuarios de forma paginada, ordenados por fecha de creación descendente. Requiere JWT.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de usuarios',
    type: UserListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  findAll(@Query() pagination: PaginationDto) {
    return this.client.send('users.findAll', pagination);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un usuario por ID',
    description: 'Devuelve los datos de un usuario específico. Requiere JWT.',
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
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  async findOne(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    try {
      return await firstValueFrom(this.client.send('users.findOne', { id }));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar un usuario',
    description:
      'Actualiza parcialmente los datos de un usuario (nombre y/o correo electrónico). La contraseña solo puede cambiarla el propio usuario desde su perfil. Requiere JWT.',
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
  async update(
    @Param('id', new ParseUUIDPipe({ version: '7' })) id: string,
    @Body() updateUser: UpdateUserDto,
  ) {
    try {
      return await firstValueFrom(
        this.client.send('users.update', { id, ...updateUser }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un usuario',
    description:
      'Elimina un usuario de forma permanente y devuelve los datos del usuario eliminado. Requiere JWT.',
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
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  @ApiBearerAuth()
  remove(@Param('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    return this.client.send('users.remove', { id }).pipe(
      catchError((err) => {
        throw new RpcException(err);
      }),
    );
  }
}
