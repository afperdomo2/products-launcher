import { IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class RemoveUserDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly id: string;

  @IsOptional()
  @IsUUID('7')
  readonly currentUserId?: string;
}
