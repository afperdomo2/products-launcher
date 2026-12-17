import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class ConfirmAvatarDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly userId: string;

  @IsUUID('7')
  @IsNotEmpty()
  readonly avatarId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  readonly fileKey: string;
}
