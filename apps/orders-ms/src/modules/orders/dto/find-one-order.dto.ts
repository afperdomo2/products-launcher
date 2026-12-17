import { Role } from '@app/common';
import { IsEnum, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class FindOneOrderDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly id: string;

  @IsOptional()
  @IsUUID('7')
  readonly userId?: string;

  @IsOptional()
  @IsEnum(Role, {
    message: `Role must be a valid enum value: ${Object.values(Role).join(', ')}`,
  })
  readonly role?: Role;
}
