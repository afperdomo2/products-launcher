import { IsNotEmpty, IsUUID } from 'class-validator';

export class RefreshAvatarDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly userId: string;
}
