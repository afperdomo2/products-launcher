import { ApiProperty } from '@nestjs/swagger';

import { PaginationMetaDto } from 'src/common/dto/pagination-meta.dto';
import { AvatarStatus, Role } from '@app/common';

export class UserResponseDto {
  @ApiProperty({
    description: 'ID único del usuario (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  id: string;

  @ApiProperty({
    description: 'Nombre completo del usuario',
    example: 'Ana Pérez',
  })
  name: string;

  @ApiProperty({
    description: 'Correo electrónico del usuario',
    example: 'ana@host.com',
  })
  email: string;

  @ApiProperty({
    description: 'Rol del usuario',
    enum: Role,
    example: Role.CUSTOMER,
  })
  role: Role;

  @ApiProperty({
    description: 'URL pública del avatar WebP (null si no tiene foto)',
    nullable: true,
    example:
      'https://afperdomocorp-products-launcher-dev-uploads.s3.us-east-2.amazonaws.com/users/0190f1a0-7b2c-7d3e-8f4a-123456789abc/img-0190f1a0-7b2c-7d3e-8f4a-123456789abd-avatar.webp',
  })
  avatarUrl: string | null;

  @ApiProperty({
    description:
      'Estado del avatar: PROCESSING mientras la Lambda genera el WebP, READY cuando está listo, null si no tiene foto',
    enum: [AvatarStatus.PROCESSING, AvatarStatus.READY],
    nullable: true,
    example: AvatarStatus.READY,
  })
  avatarStatus: AvatarStatus | null;

  @ApiProperty({
    description: 'Fecha de creación del usuario',
    example: '2026-01-15T10:30:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del usuario',
    example: '2026-01-15T10:30:00.000Z',
  })
  updatedAt: Date;
}

export class UserListResponseDto {
  @ApiProperty({
    description: 'Información de paginación',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;

  @ApiProperty({
    description: 'Usuarios de la página solicitada',
    type: [UserResponseDto],
  })
  data: UserResponseDto[];
}
